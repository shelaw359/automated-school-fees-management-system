import { Controller, Get, Query } from "@nestjs/common";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { AuditService } from "./audit.service.js";
import { ListAuditLogsDto } from "./dto/list-audit-logs.dto.js";

@Roles(Role.ADMIN)
@Controller("audit-logs")
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  list(@Query() query: ListAuditLogsDto) {
    return this.auditService.list(query.limit ?? 50);
  }
}