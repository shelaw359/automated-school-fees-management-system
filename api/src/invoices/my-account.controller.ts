import { Controller, Get, Param, ParseUUIDPipe } from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { Roles } from "../auth/roles.decorator.js";
import { Role } from "../generated/prisma/enums.js";
import { InvoicesService } from "./invoices.service.js";

// Parent portal fee views. The parent id always comes from the login token.
@Roles(Role.PARENT)
@Controller("my")
export class MyAccountController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get("summary")
  summary(@CurrentUser() parent: AuthUser) {
    return this.invoicesService.summaryForParent(parent.id);
  }

  @Get("children/:id/account")
  account(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() parent: AuthUser,
  ) {
    return this.invoicesService.accountForParent(parent.id, id);
  }
}