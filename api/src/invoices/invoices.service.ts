import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { addMoney, fmt, subtractMoney } from "../common/money.js";
import type { DecimalLike } from "../common/money.js";
import { Form, StudentStatus } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { GenerateInvoicesDto } from "./dto/generate-invoices.dto.js";
import { ListInvoicesDto } from "./dto/list-invoices.dto.js";

const termSelect = {
  id: true,
  name: true,
  academicYear: { select: { name: true } },
} as const;

const invoiceListSelect = {
  id: true,
  totalAmount: true,
  amountPaid: true,
  status: true,
  dueDate: true,
  createdAt: true,
  term: { select: termSelect },
  student: {
    select: {
      id: true,
      admissionNumber: true,
      firstName: true,
      lastName: true,
      form: true,
      stream: { select: { name: true } },
      guardian: { select: { id: true, fullName: true, phone: true } },
    },
  },
} as const;

const paymentSelect = {
  id: true,
  amount: true,
  method: true,
  reference: true,
  status: true,
  createdAt: true,
  verifiedAt: true,
  receipt: { select: { receiptNumber: true, issuedAt: true } },
} as const;

type WithMoney = { totalAmount: DecimalLike; amountPaid: DecimalLike };

/** Turns the two stored amounts into strings and adds the balance. */
function withMoney<T extends WithMoney>(invoice: T) {
  const totalAmount = fmt(invoice.totalAmount);
  const amountPaid = fmt(invoice.amountPaid);
  return {
    ...invoice,
    totalAmount,
    amountPaid,
    balance: subtractMoney(totalAmount, amountPaid),
  };
}

function withPaymentMoney<T extends { amount: DecimalLike }>(payment: T) {
  return { ...payment, amount: fmt(payment.amount) };
}

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ---------- staff ----------

  async generate(dto: GenerateInvoicesDto, actor: AuthUser) {
    const term = await this.prisma.term.findUnique({
      where: { id: dto.termId },
    });
    if (!term) {
      throw new BadRequestException("Term not found");
    }

    const forms: Form[] = dto.form ? [dto.form] : Object.values(Form);
    const structures = await this.prisma.feeStructure.findMany({
      where: { termId: dto.termId, form: { in: forms } },
      include: { items: true },
    });
    if (structures.length === 0) {
      throw new BadRequestException(
        "No fee structure exists for this term yet. Create one first.",
      );
    }

    let created = 0;
    let skipped = 0;
    for (const structure of structures) {
      const total = addMoney(structure.items.map((item) => fmt(item.amount)));
      const students = await this.prisma.student.findMany({
        where: { form: structure.form, status: StudentStatus.ACTIVE },
        select: { id: true },
      });
      if (students.length === 0) {
        continue;
      }

      // Students who already have an invoice for this term are skipped.
      const result = await this.prisma.invoice.createMany({
        data: students.map((student) => ({
          studentId: student.id,
          termId: dto.termId,
          totalAmount: total,
          dueDate: term.dueDate,
        })),
        skipDuplicates: true,
      });
      created += result.count;
      skipped += students.length - result.count;
    }

    const formsWithoutFeeStructure = forms.filter(
      (form) => !structures.some((structure) => structure.form === form),
    );

    await this.audit.record({
      userId: actor.id,
      action: "INVOICES_GENERATED",
      entity: "Term",
      entityId: term.id,
      details: {
        term: term.name,
        created,
        skipped,
        formsWithoutFeeStructure: formsWithoutFeeStructure.join(", "),
      },
    });

    return { term: term.name, created, skipped, formsWithoutFeeStructure };
  }

  async list(query: ListInvoicesDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const search = query.search?.trim();

    const studentFilter = {
      ...(query.form ? { form: query.form } : {}),
      ...(query.streamId ? { streamId: query.streamId } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: "insensitive" as const } },
              { lastName: { contains: search, mode: "insensitive" as const } },
              {
                admissionNumber: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const where = {
      ...(query.termId ? { termId: query.termId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(Object.keys(studentFilter).length > 0
        ? { student: studentFilter }
        : {}),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.invoice.findMany({
        where,
        select: invoiceListSelect,
        orderBy: [
          { student: { form: "asc" } },
          { student: { firstName: "asc" } },
        ],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return { data: rows.map(withMoney), total, page, pageSize };
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      select: {
        ...invoiceListSelect,
        payments: { select: paymentSelect, orderBy: { createdAt: "desc" } },
      },
    });
    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }
    return {
      ...withMoney(invoice),
      payments: invoice.payments.map(withPaymentMoney),
    };
  }

  // ---------- parent portal: the ownership rule ----------

  /** One child's fee account. Another parent's child answers "not found". */
  async accountForParent(parentId: string, studentId: string) {
    const student = await this.prisma.student.findFirst({
      where: { id: studentId, guardianId: parentId },
      select: {
        id: true,
        admissionNumber: true,
        firstName: true,
        lastName: true,
        form: true,
        status: true,
        stream: { select: { id: true, name: true } },
      },
    });
    if (!student) {
      throw new NotFoundException("Student not found");
    }

    const invoices = await this.prisma.invoice.findMany({
      where: { studentId },
      orderBy: { term: { startDate: "desc" } },
      select: {
        id: true,
        totalAmount: true,
        amountPaid: true,
        status: true,
        dueDate: true,
        term: { select: termSelect },
        payments: { select: paymentSelect, orderBy: { createdAt: "desc" } },
      },
    });

    const rows = invoices.map((invoice) => ({
      ...withMoney(invoice),
      payments: invoice.payments.map(withPaymentMoney),
    }));

    const totalFees = addMoney(rows.map((row) => row.totalAmount));
    const totalPaid = addMoney(rows.map((row) => row.amountPaid));

    return {
      student,
      invoices: rows,
      totals: {
        totalFees,
        totalPaid,
        balance: subtractMoney(totalFees, totalPaid),
      },
    };
  }

  /** Every child of this parent, with a combined balance across all of them. */
  async summaryForParent(parentId: string) {
    const children = await this.prisma.student.findMany({
      where: { guardianId: parentId },
      select: {
        id: true,
        admissionNumber: true,
        firstName: true,
        lastName: true,
        form: true,
        stream: { select: { name: true } },
      },
      orderBy: [{ form: "asc" }, { firstName: "asc" }],
    });

    const rows = await Promise.all(
      children.map(async (child) => {
        const sums = await this.prisma.invoice.aggregate({
          where: { studentId: child.id },
          _sum: { totalAmount: true, amountPaid: true },
        });
        const totalFees = sums._sum.totalAmount
          ? fmt(sums._sum.totalAmount)
          : "0.00";
        const totalPaid = sums._sum.amountPaid
          ? fmt(sums._sum.amountPaid)
          : "0.00";
        return {
          ...child,
          totalFees,
          totalPaid,
          balance: subtractMoney(totalFees, totalPaid),
        };
      }),
    );

    const totalFees = addMoney(rows.map((row) => row.totalFees));
    const totalPaid = addMoney(rows.map((row) => row.totalPaid));

    return {
      children: rows,
      totals: {
        totalFees,
        totalPaid,
        balance: subtractMoney(totalFees, totalPaid),
      },
    };
  }
}