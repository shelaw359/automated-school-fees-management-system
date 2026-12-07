import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AcademicModule } from "./academic/academic.module.js";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { AuditModule } from "./audit/audit.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { FeeStructuresModule } from "./fee-structures/fee-structures.module.js";
import { InvoicesModule } from "./invoices/invoices.module.js";
import { ParentsModule } from "./parents/parents.module.js";
import { PaymentsModule } from "./payments/payments.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";
import { ReceiptsModule } from "./receipts/receipts.module.js";
import { RemindersModule } from "./reminders/reminders.module.js";
import { ReportsModule } from "./reports/reports.module.js";
import { StreamsModule } from "./streams/streams.module.js";
import { StudentsModule } from "./students/students.module.js";
import { UsersModule } from "./users/users.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    AuthModule,
    UsersModule,
    StreamsModule,
    ParentsModule,
    StudentsModule,
    AcademicModule,
    FeeStructuresModule,
    InvoicesModule,
    PaymentsModule,
    ReceiptsModule,
    RemindersModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}