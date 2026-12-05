import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import bcrypt from "bcryptjs";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { Role } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateStaffDto } from "./dto/create-staff.dto.js";
import { UpdateUserDto } from "./dto/update-user.dto.js";

// Never return the password hash.
const publicUserSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(role?: Role) {
    return this.prisma.user.findMany({
      where: role ? { role } : undefined,
      select: publicUserSelect,
      orderBy: [{ role: "asc" }, { fullName: "asc" }],
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: publicUserSelect,
    });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return user;
  }

  async createStaff(dto: CreateStaffDto, actor: AuthUser) {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("A user with this email already exists");
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email,
        fullName: dto.fullName.trim(),
        phone: dto.phone?.trim() || null,
        role: dto.role,
        passwordHash,
      },
      select: publicUserSelect,
    });

    await this.audit.record({
      userId: actor.id,
      action: "USER_CREATED",
      entity: "User",
      entityId: user.id,
      details: { email: user.email, role: user.role },
    });
    return user;
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthUser) {
    const target = await this.findOne(id);

    if (dto.role !== undefined && dto.role !== target.role) {
      if (target.id === actor.id) {
        throw new BadRequestException("You cannot change your own role");
      }
      if (target.role === Role.PARENT) {
        throw new BadRequestException(
          "Parent accounts cannot be given a staff role",
        );
      }
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        fullName: dto.fullName?.trim(),
        phone: dto.phone?.trim(),
        role: dto.role,
      },
      select: publicUserSelect,
    });

    await this.audit.record({
      userId: actor.id,
      action: "USER_UPDATED",
      entity: "User",
      entityId: user.id,
      details: { email: user.email, role: user.role },
    });
    return user;
  }

  async setStatus(id: string, isActive: boolean, actor: AuthUser) {
    const target = await this.findOne(id);

    if (target.id === actor.id && !isActive) {
      throw new BadRequestException("You cannot deactivate your own account");
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: { isActive },
      select: publicUserSelect,
    });

    await this.audit.record({
      userId: actor.id,
      action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
      entity: "User",
      entityId: user.id,
      details: { email: user.email },
    });
    return user;
  }

  async resetPassword(id: string, newPassword: string, actor: AuthUser) {
    const target = await this.findOne(id);

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });

    await this.audit.record({
      userId: actor.id,
      action: "PASSWORD_RESET",
      entity: "User",
      entityId: target.id,
      details: { email: target.email },
    });
    return { message: "Password updated" };
  }
}