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
import { CreateParentDto } from "./dto/create-parent.dto.js";
import { ListParentsDto } from "./dto/list-parents.dto.js";
import { UpdateParentDto } from "./dto/update-parent.dto.js";
import { ParentsService } from "./parents.service.js";

@Roles(Role.BURSAR, Role.ADMIN)
@Controller("parents")
export class ParentsController {
  constructor(private readonly parentsService: ParentsService) {}

  @Get()
  list(@Query() query: ListParentsDto) {
    return this.parentsService.list(query.search);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.parentsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateParentDto, @CurrentUser() actor: AuthUser) {
    return this.parentsService.create(dto, actor);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateParentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.parentsService.update(id, dto, actor);
  }
}