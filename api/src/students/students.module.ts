import { Module } from "@nestjs/common";
import { MyChildrenController } from "./my-children.controller.js";
import { StudentsController } from "./students.controller.js";
import { StudentsService } from "./students.service.js";

@Module({
  controllers: [StudentsController, MyChildrenController],
  providers: [StudentsService],
  exports: [StudentsService],
})
export class StudentsModule {}