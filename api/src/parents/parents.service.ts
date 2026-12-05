import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import bcrypt from "bcryptjs";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { Role } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateParentDto } from "./dto/create-parent.dto.js";
import { UpdateParentDto } from "./dto/update-parent.dto.js";

const parentSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  isActive: true,
  createdAt: true,
} as const;

@Injectable()
export class ParentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(search?: string) {
    const term = search?.trim();
    return this.prisma.user.findMany({
      where: {
        role: Role.PARENT,
        ...(term
          ? {
              OR: [
                { fullName: { contains: term, mode: "insensitive" as const } },
                { email: { contains: term, mode: "insensitive" as const } },
                { phone: { contains: term } },
              ],
            }
          : {}),
      },
      select: { ...parentSelect, _count: { select: { children: true } } },
      orderBy: { fullName: "asc" },
    });
  }

  async findOne(id: string) {
    const parent = await this.prisma.user.findFirst({
      where: { id, role: Role.PARENT },
      select: {
        ...parentSelect,
        children: {
          select: {
            id: true,
            admissionNumber: true,
            firstName: true,
            lastName: true,
            form: true,
            status: true,
            stream: { select: { id: true, name: true } },
          },
          orderBy: { firstName: "asc" },
        },
      },
    });
    if (!parent) {
      throw new NotFoundException("Parent not found");
    }
    return parent;
  }

  async create(dto: CreateParentDto, actor: AuthUser) {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("A user with this email already exists");
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const parent = await this.prisma.user.create({
      data: {
        email,
        fullName: dto.fullName.trim(),
        phone: dto.phone?.trim() || null,
        role: Role.PARENT,
        passwordHash,
      },
      select: parentSelect,
    });

    await this.audit.record({
      userId: actor.id,
      action: "PARENT_REGISTERED",
      entity: "User",
      entityId: parent.id,
      details: { email: parent.email },
    });
    return parent;
  }

  async update(id: string, dto: UpdateParentDto, actor: AuthUser) {
    await this.findOne(id);

    const parent = await this.prisma.user.update({
      where: { id },
      data: {
        fullName: dto.fullName?.trim(),
        phone: dto.phone?.trim(),
      },
      select: parentSelect,
    });

    await this.audit.record({
      userId: actor.id,
      action: "PARENT_UPDATED",
      entity: "User",
      entityId: parent.id,
      details: { email: parent.email },
    });
    return parent;
  }
}