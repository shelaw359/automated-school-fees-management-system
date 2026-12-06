import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateAcademicYearDto } from "./dto/create-academic-year.dto.js";
import { CreateTermDto } from "./dto/create-term.dto.js";

@Injectable()
export class AcademicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list() {
    return this.prisma.academicYear.findMany({
      orderBy: { startDate: "desc" },
      include: { terms: { orderBy: { startDate: "asc" } } },
    });
  }

  async createYear(dto: CreateAcademicYearDto, actor: AuthUser) {
    const name = dto.name.trim();
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (endDate <= startDate) {
      throw new BadRequestException("The end date must be after the start date");
    }

    const existing = await this.prisma.academicYear.findUnique({
      where: { name },
    });
    if (existing) {
      throw new ConflictException("An academic year with this name already exists");
    }

    const year = await this.prisma.$transaction(async (tx) => {
      if (dto.isCurrent) {
        await tx.academicYear.updateMany({ data: { isCurrent: false } });
      }
      return tx.academicYear.create({
        data: { name, startDate, endDate, isCurrent: dto.isCurrent ?? false },
      });
    });

    await this.audit.record({
      userId: actor.id,
      action: "ACADEMIC_YEAR_CREATED",
      entity: "AcademicYear",
      entityId: year.id,
      details: { name: year.name },
    });
    return year;
  }

  async createTerm(yearId: string, dto: CreateTermDto, actor: AuthUser) {
    const year = await this.prisma.academicYear.findUnique({
      where: { id: yearId },
    });
    if (!year) {
      throw new NotFoundException("Academic year not found");
    }

    const name = dto.name.trim();
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    const dueDate = new Date(dto.dueDate);

    if (endDate <= startDate) {
      throw new BadRequestException("The end date must be after the start date");
    }
    if (startDate < year.startDate || endDate > year.endDate) {
      throw new BadRequestException("The term must fall within the academic year");
    }
    if (dueDate < startDate || dueDate > endDate) {
      throw new BadRequestException("The due date must fall within the term");
    }

    const existing = await this.prisma.term.findUnique({
      where: { academicYearId_name: { academicYearId: yearId, name } },
    });
    if (existing) {
      throw new ConflictException("This academic year already has a term with that name");
    }

    const term = await this.prisma.term.create({
      data: { academicYearId: yearId, name, startDate, endDate, dueDate },
    });

    await this.audit.record({
      userId: actor.id,
      action: "TERM_CREATED",
      entity: "Term",
      entityId: term.id,
      details: { name: term.name, academicYear: year.name },
    });
    return term;
  }
}