import { Controller, Get, Query } from "@nestjs/common";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { SummaryQueryDto } from "./dto/summary-query.dto.js";
import { ReportsService } from "./reports.service.js";

// Read-only: the principal watches the money, the bursar and admin may too.
@Roles(Role.PRINCIPAL, Role.BURSAR, Role.ADMIN)
@Controller("reports")
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get("summary")
  summary(@Query() query: SummaryQueryDto) {
    return this.reportsService.summary(query.termId);
  }
}