import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { CreateFeeStructureDto } from "./dto/create-fee-structure.dto.js";
import { ListFeeStructuresDto } from "./dto/list-fee-structures.dto.js";
import { ReplaceFeeItemsDto } from "./dto/replace-fee-items.dto.js";
import { FeeStructuresService } from "./fee-structures.service.js";

// The principal may read; only the bursar and admin may change fees.
@Roles(Role.BURSAR, Role.ADMIN, Role.PRINCIPAL)
@Controller("fee-structures")
export class FeeStructuresController {
  constructor(private readonly feeStructuresService: FeeStructuresService) {}

  @Get()
  list(@Query() query: ListFeeStructuresDto) {
    return this.feeStructuresService.list(query);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.feeStructuresService.findOne(id);
  }

  @Roles(Role.BURSAR, Role.ADMIN)
  @Post()
  create(@Body() dto: CreateFeeStructureDto, @CurrentUser() actor: AuthUser) {
    return this.feeStructuresService.create(dto, actor);
  }

  @Roles(Role.BURSAR, Role.ADMIN)
  @Put(":id/items")
  replaceItems(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: ReplaceFeeItemsDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.feeStructuresService.replaceItems(id, dto, actor);
  }
}