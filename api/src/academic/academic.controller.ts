import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { AcademicService } from "./academic.service.js";
import { CreateAcademicYearDto } from "./dto/create-academic-year.dto.js";
import { CreateTermDto } from "./dto/create-term.dto.js";

@Controller("academic-years")
export class AcademicController {
  constructor(private readonly academicService: AcademicService) {}

  // Any logged-in user may read the calendar.
  @Get()
  list() {
    return this.academicService.list();
  }

  @Roles(Role.ADMIN)
  @Post()
  createYear(
    @Body() dto: CreateAcademicYearDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.academicService.createYear(dto, actor);
  }

  @Roles(Role.ADMIN)
  @Post(":id/terms")
  createTerm(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: CreateTermDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.academicService.createTerm(id, dto, actor);
  }
}