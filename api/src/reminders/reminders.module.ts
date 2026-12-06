import { Module } from "@nestjs/common";
import { EmailService } from "./email.service.js";
import {
  MyRemindersController,
  RemindersController,
} from "./reminders.controller.js";
import { RemindersService } from "./reminders.service.js";

@Module({
  controllers: [RemindersController, MyRemindersController],
  providers: [RemindersService, EmailService],
  exports: [RemindersService],
})
export class RemindersModule {}