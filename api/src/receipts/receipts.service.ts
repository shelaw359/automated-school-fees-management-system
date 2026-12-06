import { Injectable, NotFoundException } from "@nestjs/common";
import { fmt, subtractMoney } from "../common/money.js";
import type { DecimalLike } from "../common/money.js";
import { PaymentStatus } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";

const receiptSelect = {
  receiptNumber: true,
  issuedAt: true,
  payment: {
    select: {
      amount: true,
      method: true,
      reference: true,
      verifiedAt: true,
      invoiceId: true,
      recordedBy: { select: { fullName: true } },
      verifiedBy: { select: { fullName: true } },
      invoice: {
        select: {
          totalAmount: true,
          term: {
            select: { name: true, academicYear: { select: { name: true } } },
          },
          student: {
            select: {
              admissionNumber: true,
              firstName: true,
              lastName: true,
              form: true,
              stream: { select: { name: true } },
              guardian: { select: { fullName: true } },
            },
          },
        },
      },
    },
  },
} as const;

type ReceiptRow = {
  receiptNumber: string;
  issuedAt: Date;
  payment: {
    amount: DecimalLike;
    method: string;
    reference: string | null;
    verifiedAt: Date | null;
    invoiceId: string;
    recordedBy: { fullName: string };
    verifiedBy: { fullName: string } | null;
    invoice: {
      totalAmount: DecimalLike;
      term: { name: string; academicYear: { name: string } };
      student: {
        admissionNumber: string;
        firstName: string;
        lastName: string;
        form: string;
        stream: { name: string };
        guardian: { fullName: string };
      };
    };
  };
};

@Injectable()
export class ReceiptsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Staff may open any receipt. */
  async findForStaff(receiptNumber: string) {
    const receipt = await this.prisma.receipt.findFirst({
      where: { receiptNumber },
      select: receiptSelect,
    });
    if (!receipt) {
      throw new NotFoundException("Receipt not found");
    }
    return this.build(receipt);
  }

  /** A parent may open only receipts for their own children. Anything else is "not found". */
  async findForParent(parentId: string, receiptNumber: string) {
    const receipt = await this.prisma.receipt.findFirst({
      where: {
        receiptNumber,
        payment: { invoice: { student: { guardianId: parentId } } },
      },
      select: receiptSelect,
    });
    if (!receipt) {
      throw new NotFoundException("Receipt not found");
    }
    return this.build(receipt);
  }

  private async build(receipt: ReceiptRow) {
    const { payment } = receipt;
    const { student, term } = payment.invoice;

    // What had been paid on the invoice up to and including this payment.
    const upTo = payment.verifiedAt ?? receipt.issuedAt;
    const paid = await this.prisma.payment.aggregate({
      where: {
        invoiceId: payment.invoiceId,
        status: PaymentStatus.VERIFIED,
        verifiedAt: { lte: upTo },
      },
      _sum: { amount: true },
    });

    const totalFees = fmt(payment.invoice.totalAmount);
    const paidToDate = paid._sum.amount ? fmt(paid._sum.amount) : "0.00";

    return {
      receiptNumber: receipt.receiptNumber,
      issuedAt: receipt.issuedAt,
      student: {
        admissionNumber: student.admissionNumber,
        name: `${student.firstName} ${student.lastName}`,
        form: student.form,
        stream: student.stream.name,
        guardian: student.guardian.fullName,
      },
      term: `${term.name} ${term.academicYear.name}`,
      payment: {
        amount: fmt(payment.amount),
        method: payment.method,
        reference: payment.reference,
        receivedBy: payment.recordedBy.fullName,
        verifiedBy: payment.verifiedBy?.fullName ?? null,
        verifiedAt: payment.verifiedAt,
      },
      account: {
        totalFees,
        paidToDate,
        balanceAfter: subtractMoney(totalFees, paidToDate),
      },
    };
  }
}