import { Module } from "@nestjs/common";
import { InvoicesController } from "./invoices.controller.js";
import { InvoicesService } from "./invoices.service.js";
import { MyAccountController } from "./my-account.controller.js";

@Module({
  controllers: [InvoicesController, MyAccountController],
  providers: [InvoicesService],
  exports: [InvoicesService],
})
export class InvoicesModule {}