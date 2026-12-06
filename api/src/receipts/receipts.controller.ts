import { Controller, Get, Param } from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { ReceiptsService } from "./receipts.service.js";

@Roles(Role.BURSAR, Role.ADMIN, Role.PRINCIPAL)
@Controller("receipts")
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Get(":receiptNumber")
  findOne(@Param("receiptNumber") receiptNumber: string) {
    return this.receiptsService.findForStaff(receiptNumber);
  }
}

// The parent portal. The parent id always comes from the login token.
@Roles(Role.PARENT)
@Controller("my/receipts")
export class MyReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Get(":receiptNumber")
  findOne(
    @Param("receiptNumber") receiptNumber: string,
    @CurrentUser() parent: AuthUser,
  ) {
    return this.receiptsService.findForParent(parent.id, receiptNumber);
  }
}