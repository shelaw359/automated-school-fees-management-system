import { ConflictException, Injectable } from "@nestjs/common";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateStreamDto } from "./dto/create-stream.dto.js";

@Injectable()
export class StreamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list() {
    return this.prisma.stream.findMany({ orderBy: { name: "asc" } });
  }

  async create(dto: CreateStreamDto, actor: AuthUser) {
    const name = dto.name.trim();

    const existing = await this.prisma.stream.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
    if (existing) {
      throw new ConflictException("A stream with this name already exists");
    }

    const stream = await this.prisma.stream.create({ data: { name } });

    await this.audit.record({
      userId: actor.id,
      action: "STREAM_CREATED",
      entity: "Stream",
      entityId: stream.id,
      details: { name: stream.name },
    });
    return stream;
  }
}