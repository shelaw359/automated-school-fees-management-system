import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { GenerateInvoicesDto } from "./dto/generate-invoices.dto.js";
import { ListInvoicesDto } from "./dto/list-invoices.dto.js";
import { InvoicesService } from "./invoices.service.js";

@Roles(Role.BURSAR, Role.ADMIN, Role.PRINCIPAL)
@Controller("invoices")
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Roles(Role.BURSAR, Role.ADMIN)
  @Post("generate")
  generate(@Body() dto: GenerateInvoicesDto, @CurrentUser() actor: AuthUser) {
    return this.invoicesService.generate(dto, actor);
  }

  @Get()
  list(@Query() query: ListInvoicesDto) {
    return this.invoicesService.list(query);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.invoicesService.findOne(id);
  }
}