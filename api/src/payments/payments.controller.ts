import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { ListPaymentsDto } from "./dto/list-payments.dto.js";
import { RecordPaymentDto } from "./dto/record-payment.dto.js";
import { RejectPaymentDto } from "./dto/reject-payment.dto.js";
import { PaymentsService } from "./payments.service.js";

// The principal may read; only the bursar and admin may record, verify or reject.
@Roles(Role.BURSAR, Role.ADMIN, Role.PRINCIPAL)
@Controller("payments")
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  list(@Query() query: ListPaymentsDto) {
    return this.paymentsService.list(query);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.paymentsService.findOne(id);
  }

  @Roles(Role.BURSAR, Role.ADMIN)
  @Post()
  record(@Body() dto: RecordPaymentDto, @CurrentUser() actor: AuthUser) {
    return this.paymentsService.record(dto, actor);
  }

  @Roles(Role.BURSAR, Role.ADMIN)
  @Post(":id/verify")
  @HttpCode(200)
  verify(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.paymentsService.verify(id, actor);
  }

  @Roles(Role.BURSAR, Role.ADMIN)
  @Post(":id/reject")
  @HttpCode(200)
  reject(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: RejectPaymentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.paymentsService.reject(id, dto, actor);
  }
}