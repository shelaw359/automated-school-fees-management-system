import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { Role } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateStudentDto } from "./dto/create-student.dto.js";
import { ListStudentsDto } from "./dto/list-students.dto.js";
import { UpdateStudentDto } from "./dto/update-student.dto.js";

// What staff see.
const staffStudentSelect = {
  id: true,
  admissionNumber: true,
  firstName: true,
  lastName: true,
  form: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  stream: { select: { id: true, name: true } },
  guardian: {
    select: { id: true, fullName: true, email: true, phone: true },
  },
} as const;

// What a parent sees about their own child (no guardian details).
const parentStudentSelect = {
  id: true,
  admissionNumber: true,
  firstName: true,
  lastName: true,
  form: true,
  status: true,
  stream: { select: { id: true, name: true } },
} as const;

@Injectable()
export class StudentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ---------- staff ----------

  async list(query: ListStudentsDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const search = query.search?.trim();

    const where = {
      ...(query.form ? { form: query.form } : {}),
      ...(query.streamId ? { streamId: query.streamId } : {}),
      ...(query.status ? { status: query.status } : {}),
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

    const [data, total] = await this.prisma.$transaction([
      this.prisma.student.findMany({
        where,
        select: staffStudentSelect,
        orderBy: [{ form: "asc" }, { firstName: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.student.count({ where }),
    ]);

    return { data, total, page, pageSize };
  }

  async findOne(id: string) {
    const student = await this.prisma.student.findUnique({
      where: { id },
      select: staffStudentSelect,
    });
    if (!student) {
      throw new NotFoundException("Student not found");
    }
    return student;
  }

  async create(dto: CreateStudentDto, actor: AuthUser) {
    const admissionNumber = dto.admissionNumber.trim().toUpperCase();

    const existing = await this.prisma.student.findUnique({
      where: { admissionNumber },
    });
    if (existing) {
      throw new ConflictException("This admission number is already in use");
    }

    await this.assertGuardian(dto.guardianId);

    const stream = await this.prisma.stream.findUnique({
      where: { id: dto.streamId },
    });
    if (!stream) {
      throw new BadRequestException("Stream not found");
    }

    const student = await this.prisma.student.create({
      data: {
        admissionNumber,
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        form: dto.form,
        streamId: dto.streamId,
        guardianId: dto.guardianId,
      },
      select: staffStudentSelect,
    });

    await this.audit.record({
      userId: actor.id,
      action: "STUDENT_REGISTERED",
      entity: "Student",
      entityId: student.id,
      details: {
        admissionNumber: student.admissionNumber,
        form: student.form,
        stream: student.stream.name,
      },
    });
    return student;
  }

  async update(id: string, dto: UpdateStudentDto, actor: AuthUser) {
    await this.findOne(id);

    if (dto.guardianId) {
      await this.assertGuardian(dto.guardianId);
    }

    const student = await this.prisma.student.update({
      where: { id },
      data: {
        firstName: dto.firstName?.trim(),
        lastName: dto.lastName?.trim(),
        form: dto.form,
        guardianId: dto.guardianId,
        status: dto.status,
      },
      select: staffStudentSelect,
    });

    await this.audit.record({
      userId: actor.id,
      action: "STUDENT_UPDATED",
      entity: "Student",
      entityId: student.id,
      details: {
        admissionNumber: student.admissionNumber,
        form: student.form,
        status: student.status,
      },
    });
    return student;
  }

  // ---------- parent portal: the ownership rule ----------

  listForParent(parentId: string) {
    return this.prisma.student.findMany({
      where: { guardianId: parentId },
      select: parentStudentSelect,
      orderBy: [{ form: "asc" }, { firstName: "asc" }],
    });
  }

  /**
   * Returns the child only if it belongs to this parent. Otherwise it answers
   * "not found", so a parent cannot even confirm that another child exists.
   */
  async findForParent(parentId: string, studentId: string) {
    const student = await this.prisma.student.findFirst({
      where: { id: studentId, guardianId: parentId },
      select: parentStudentSelect,
    });
    if (!student) {
      throw new NotFoundException("Student not found");
    }
    return student;
  }

  // ---------- helpers ----------

  private async assertGuardian(guardianId: string) {
    const guardian = await this.prisma.user.findFirst({
      where: { id: guardianId, role: Role.PARENT },
    });
    if (!guardian) {
      throw new BadRequestException(
        "Guardian must be an existing parent account",
      );
    }
    if (!guardian.isActive) {
      throw new BadRequestException("This parent account is deactivated");
    }
  }
}