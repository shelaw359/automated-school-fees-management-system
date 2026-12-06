import { Module } from "@nestjs/common";
import { MyReceiptsController, ReceiptsController } from "./receipts.controller.js";
import { ReceiptsService } from "./receipts.service.js";

@Module({
  controllers: [ReceiptsController, MyReceiptsController],
  providers: [ReceiptsService],
  exports: [ReceiptsService],
})
export class ReceiptsModule {}