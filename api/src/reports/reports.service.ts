import { Injectable, NotFoundException } from "@nestjs/common";
import { kenyaDate } from "../common/format.js";
import { fmt } from "../common/money.js";
import { PaymentStatus } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { collectionsByMethod, summarize } from "./reports.calc.js";

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Fee collection figures for one term. "now" can be passed in for testing. */
  async summary(termId: string, now: Date = new Date()) {
    const term = await this.prisma.term.findUnique({
      where: { id: termId },
      select: {
        id: true,
        name: true,
        dueDate: true,
        academicYear: { select: { name: true } },
      },
    });
    if (!term) {
      throw new NotFoundException("Term not found");
    }

    const [invoices, verified, pendingPayments] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { termId },
        select: {
          totalAmount: true,
          amountPaid: true,
          status: true,
          dueDate: true,
          student: {
            select: {
              form: true,
              stream: { select: { id: true, name: true } },
            },
          },
        },
      }),
      this.prisma.payment.findMany({
        where: { status: PaymentStatus.VERIFIED, invoice: { termId } },
        select: { method: true, amount: true },
      }),
      this.prisma.payment.count({
        where: { status: PaymentStatus.PENDING, invoice: { termId } },
      }),
    ]);

    const rows = invoices.map((invoice) => ({
      totalAmount: fmt(invoice.totalAmount),
      amountPaid: fmt(invoice.amountPaid),
      status: invoice.status,
      dueDate: invoice.dueDate,
      form: invoice.student.form,
      streamId: invoice.student.stream.id,
      streamName: invoice.student.stream.name,
    }));

    return {
      term: {
        id: term.id,
        name: term.name,
        academicYear: term.academicYear.name,
        dueDate: term.dueDate,
      },
      generatedAt: now.toISOString(),
      pendingPayments,
      ...summarize(rows, kenyaDate(now)),
      collectionsByMethod: collectionsByMethod(
        verified.map((payment) => ({
          method: payment.method,
          amount: fmt(payment.amount),
        })),
      ),
    };
  }
}