import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { addMoney, fmt } from "../common/money.js";
import type { DecimalLike } from "../common/money.js";
import type { Form } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateFeeStructureDto } from "./dto/create-fee-structure.dto.js";
import { FeeItemDto } from "./dto/fee-item.dto.js";
import { ListFeeStructuresDto } from "./dto/list-fee-structures.dto.js";
import { ReplaceFeeItemsDto } from "./dto/replace-fee-items.dto.js";

const structureSelect = {
  id: true,
  form: true,
  term: {
    select: {
      id: true,
      name: true,
      academicYear: { select: { name: true } },
    },
  },
  items: {
    select: { id: true, name: true, amount: true },
    orderBy: { name: "asc" },
  },
} as const;

type StructureRow = {
  id: string;
  form: Form;
  term: { id: string; name: string; academicYear: { name: string } };
  items: { id: string; name: string; amount: DecimalLike }[];
};

function present(structure: StructureRow) {
  const items = structure.items.map((item) => ({
    ...item,
    amount: fmt(item.amount),
  }));
  return {
    ...structure,
    items,
    total: addMoney(items.map((item) => item.amount)),
  };
}

function assertUniqueNames(items: FeeItemDto[]) {
  const names = items.map((item) => item.name.trim().toLowerCase());
  if (new Set(names).size !== names.length) {
    throw new BadRequestException("Each fee item must have a different name");
  }
}

@Injectable()
export class FeeStructuresService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(query: ListFeeStructuresDto) {
    const structures = await this.prisma.feeStructure.findMany({
      where: {
        ...(query.termId ? { termId: query.termId } : {}),
        ...(query.form ? { form: query.form } : {}),
      },
      select: structureSelect,
      orderBy: [{ form: "asc" }],
    });
    return structures.map(present);
  }

  async findOne(id: string) {
    const structure = await this.prisma.feeStructure.findUnique({
      where: { id },
      select: structureSelect,
    });
    if (!structure) {
      throw new NotFoundException("Fee structure not found");
    }
    return present(structure);
  }

  async create(dto: CreateFeeStructureDto, actor: AuthUser) {
    const term = await this.prisma.term.findUnique({
      where: { id: dto.termId },
    });
    if (!term) {
      throw new BadRequestException("Term not found");
    }

    const existing = await this.prisma.feeStructure.findUnique({
      where: { form_termId: { form: dto.form, termId: dto.termId } },
    });
    if (existing) {
      throw new ConflictException(
        "A fee structure already exists for this form and term",
      );
    }

    assertUniqueNames(dto.items);

    const structure = await this.prisma.feeStructure.create({
      data: {
        form: dto.form,
        termId: dto.termId,
        items: {
          create: dto.items.map((item) => ({
            name: item.name.trim(),
            amount: item.amount.toFixed(2),
          })),
        },
      },
      select: structureSelect,
    });

    const view = present(structure);
    await this.audit.record({
      userId: actor.id,
      action: "FEE_STRUCTURE_CREATED",
      entity: "FeeStructure",
      entityId: view.id,
      details: { form: view.form, term: view.term.name, total: view.total },
    });
    return view;
  }

  async replaceItems(id: string, dto: ReplaceFeeItemsDto, actor: AuthUser) {
    const structure = await this.prisma.feeStructure.findUnique({
      where: { id },
      select: { id: true, form: true, termId: true },
    });
    if (!structure) {
      throw new NotFoundException("Fee structure not found");
    }

    // Once invoices exist they carry a fixed total, so the fees must not change.
    const invoiceCount = await this.prisma.invoice.count({
      where: { termId: structure.termId, student: { form: structure.form } },
    });
    if (invoiceCount > 0) {
      throw new ConflictException(
        "Invoices have already been generated for this form and term, so the fees can no longer be changed",
      );
    }

    assertUniqueNames(dto.items);

    await this.prisma.$transaction([
      this.prisma.feeItem.deleteMany({ where: { feeStructureId: id } }),
      this.prisma.feeItem.createMany({
        data: dto.items.map((item) => ({
          feeStructureId: id,
          name: item.name.trim(),
          amount: item.amount.toFixed(2),
        })),
      }),
    ]);

    const view = await this.findOne(id);
    await this.audit.record({
      userId: actor.id,
      action: "FEE_STRUCTURE_UPDATED",
      entity: "FeeStructure",
      entityId: id,
      details: { form: view.form, term: view.term.name, total: view.total },
    });
    return view;
  }
}