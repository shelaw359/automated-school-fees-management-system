import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { CreateStudentDto } from "./dto/create-student.dto.js";
import { ListStudentsDto } from "./dto/list-students.dto.js";
import { UpdateStudentDto } from "./dto/update-student.dto.js";
import { StudentsService } from "./students.service.js";

// Staff may read; only the bursar and admin may change records.
@Roles(Role.BURSAR, Role.ADMIN, Role.PRINCIPAL)
@Controller("students")
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  list(@Query() query: ListStudentsDto) {
    return this.studentsService.list(query);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.studentsService.findOne(id);
  }

  @Roles(Role.BURSAR, Role.ADMIN)
  @Post()
  create(@Body() dto: CreateStudentDto, @CurrentUser() actor: AuthUser) {
    return this.studentsService.create(dto, actor);
  }

  @Roles(Role.BURSAR, Role.ADMIN)
  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.update(id, dto, actor);
  }
}