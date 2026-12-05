import { Controller, Get, Param, ParseUUIDPipe } from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { StudentsService } from "./students.service.js";

// The parent portal. The parent id always comes from the login token,
// never from the request, so a parent can only ever reach their own children.
@Roles(Role.PARENT)
@Controller("my/children")
export class MyChildrenController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  list(@CurrentUser() parent: AuthUser) {
    return this.studentsService.listForParent(parent.id);
  }

  @Get(":id")
  findOne(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() parent: AuthUser,
  ) {
    return this.studentsService.findForParent(parent.id, id);
  }
}