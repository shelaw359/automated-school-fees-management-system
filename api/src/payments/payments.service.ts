import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { addMoney, fmt, subtractMoney, toCents } from "../common/money.js";
import type { DecimalLike } from "../common/money.js";
import { isUniqueViolation } from "../common/prisma-errors.js";
import { InvoiceStatus, PaymentStatus } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { ListPaymentsDto } from "./dto/list-payments.dto.js";
import { RecordPaymentDto } from "./dto/record-payment.dto.js";
import { RejectPaymentDto } from "./dto/reject-payment.dto.js";

// Receipt numbers are handed out one at a time, using this database lock.
const RECEIPT_LOCK_ID = 7001;

const paymentSelect = {
  id: true,
  amount: true,
  method: true,
  reference: true,
  status: true,
  notes: true,
  createdAt: true,
  verifiedAt: true,
  recordedBy: { select: { id: true, fullName: true } },
  verifiedBy: { select: { id: true, fullName: true } },
  receipt: { select: { receiptNumber: true, issuedAt: true } },
  invoice: {
    select: {
      id: true,
      totalAmount: true,
      amountPaid: true,
      status: true,
      term: { select: { id: true, name: true } },
      student: {
        select: {
          id: true,
          admissionNumber: true,
          firstName: true,
          lastName: true,
          form: true,
          stream: { select: { name: true } },
        },
      },
    },
  },
} as const;

type PaymentRow = {
  amount: DecimalLike;
  invoice: { totalAmount: DecimalLike; amountPaid: DecimalLike };
};

/** Turns stored decimals into strings and adds the invoice balance. */
function present<T extends PaymentRow>(row: T) {
  const totalAmount = fmt(row.invoice.totalAmount);
  const amountPaid = fmt(row.invoice.amountPaid);
  return {
    ...row,
    amount: fmt(row.amount),
    invoice: {
      ...row.invoice,
      totalAmount,
      amountPaid,
      balance: subtractMoney(totalAmount, amountPaid),
    },
  };
}

/** The year as it is in Kenya, so a payment made on 1 January 01:00 EAT counts as the new year. */
function kenyaYear(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
  }).format(date);
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ---------- reading ----------

  async list(query: ListPaymentsDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const search = query.search?.trim();

    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.method ? { method: query.method } : {}),
      ...(query.invoiceId ? { invoiceId: query.invoiceId } : {}),
      ...(query.termId ? { invoice: { termId: query.termId } } : {}),
      ...(search
        ? {
            OR: [
              {
                reference: { contains: search, mode: "insensitive" as const },
              },
              {
                invoice: {
                  student: {
                    OR: [
                      {
                        firstName: {
                          contains: search,
                          mode: "insensitive" as const,
                        },
                      },
                      {
                        lastName: {
                          contains: search,
                          mode: "insensitive" as const,
                        },
                      },
                      {
                        admissionNumber: {
                          contains: search,
                          mode: "insensitive" as const,
                        },
                      },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        select: paymentSelect,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.payment.count({ where }),
    ]);

    return { data: rows.map(present), total, page, pageSize };
  }

  async findOne(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      select: paymentSelect,
    });
    if (!payment) {
      throw new NotFoundException("Payment not found");
    }
    return present(payment);
  }

  // ---------- recording ----------

  async record(dto: RecordPaymentDto, actor: AuthUser) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: dto.invoiceId },
      select: { id: true, status: true, totalAmount: true, amountPaid: true },
    });
    if (!invoice) {
      throw new BadRequestException("Invoice not found");
    }
    if (invoice.status === InvoiceStatus.PAID) {
      throw new ConflictException("This invoice is already fully paid");
    }

    const balance = subtractMoney(
      fmt(invoice.totalAmount),
      fmt(invoice.amountPaid),
    );
    const amount = dto.amount.toFixed(2);
    if (toCents(amount) > toCents(balance)) {
      throw new BadRequestException(
        `The payment of ${amount} is more than the outstanding balance of ${balance}`,
      );
    }

    const reference = dto.reference?.trim().toUpperCase() || null;
    if (reference) {
      const existing = await this.prisma.payment.findUnique({
        where: { reference },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException(
          "This payment reference has already been recorded",
        );
      }
    }

    let payment;
    try {
      payment = await this.prisma.payment.create({
        data: {
          invoiceId: dto.invoiceId,
          amount,
          method: dto.method,
          reference,
          notes: dto.notes?.trim() || null,
          recordedById: actor.id,
        },
        select: paymentSelect,
      });
    } catch (error) {
      // Two people recording the same reference at the same moment.
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          "This payment reference has already been recorded",
        );
      }
      throw error;
    }

    await this.audit.record({
      userId: actor.id,
      action: "PAYMENT_RECORDED",
      entity: "Payment",
      entityId: payment.id,
      details: { amount, method: dto.method, reference },
    });
    return present(payment);
  }

  // ---------- verifying ----------

  /**
   * Marks a pending payment as verified, adds it to the invoice and issues the
   * receipt. This all happens in one database transaction: either everything is
   * saved, or nothing is.
   */
  async verify(id: string, actor: AuthUser) {
    const result = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          amount: true,
          reference: true,
          invoiceId: true,
          invoice: { select: { totalAmount: true, amountPaid: true } },
        },
      });
      if (!payment) {
        throw new NotFoundException("Payment not found");
      }
      if (payment.status !== PaymentStatus.PENDING) {
        throw new ConflictException(
          `This payment is already ${payment.status.toLowerCase()}`,
        );
      }

      const total = fmt(payment.invoice.totalAmount);
      const paid = fmt(payment.invoice.amountPaid);
      const amount = fmt(payment.amount);

      // Re-check at verification time: other payments may have been verified since.
      if (toCents(amount) > toCents(subtractMoney(total, paid))) {
        throw new ConflictException(
          "This payment is larger than the invoice's outstanding balance. Reject it and record the correct amount",
        );
      }

      const newPaid = addMoney([paid, amount]);
      const newStatus =
        toCents(newPaid) >= toCents(total)
          ? InvoiceStatus.PAID
          : InvoiceStatus.PARTIAL;
      const now = new Date();

      // Claim the payment. If someone else just verified it, nothing is updated.
      const claimed = await tx.payment.updateMany({
        where: { id, status: PaymentStatus.PENDING },
        data: {
          status: PaymentStatus.VERIFIED,
          verifiedById: actor.id,
          verifiedAt: now,
        },
      });
      if (claimed.count !== 1) {
        throw new ConflictException("This payment was already processed");
      }

      // Update the invoice only if its paid amount is still what we read.
      const updated = await tx.invoice.updateMany({
        where: {
          id: payment.invoiceId,
          amountPaid: payment.invoice.amountPaid,
        },
        data: { amountPaid: newPaid, status: newStatus },
      });
      if (updated.count !== 1) {
        throw new ConflictException(
          "The invoice changed while verifying. Please try again",
        );
      }

      // One receipt number at a time, so numbers never repeat or skip.
      await tx.$executeRawUnsafe(
        `SELECT pg_advisory_xact_lock(${RECEIPT_LOCK_ID})`,
      );
      const receiptNumber = await this.nextReceiptNumber(tx, now);
      const receipt = await tx.receipt.create({
        data: { receiptNumber, paymentId: id },
      });

      const view = await tx.payment.findUniqueOrThrow({
        where: { id },
        select: paymentSelect,
      });

      return {
        view,
        receipt,
        reference: payment.reference,
        amount,
        invoiceStatus: newStatus,
      };
    });

    await this.audit.record({
      userId: actor.id,
      action: "PAYMENT_VERIFIED",
      entity: "Payment",
      entityId: id,
      details: {
        amount: result.amount,
        reference: result.reference ?? null,
        receiptNumber: result.receipt.receiptNumber,
        invoiceStatus: result.invoiceStatus,
      },
    });

    return {
      payment: present(result.view),
      receipt: {
        receiptNumber: result.receipt.receiptNumber,
        issuedAt: result.receipt.issuedAt,
      },
    };
  }

  // ---------- rejecting ----------

  async reject(id: string, dto: RejectPaymentDto, actor: AuthUser) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        notes: true,
        reference: true,
        amount: true,
      },
    });
    if (!payment) {
      throw new NotFoundException("Payment not found");
    }
    if (payment.status !== PaymentStatus.PENDING) {
      throw new ConflictException(
        `This payment is already ${payment.status.toLowerCase()}`,
      );
    }

    const reason = dto.reason.trim();
    const notes = [payment.notes, `Rejected: ${reason}`]
      .filter(Boolean)
      .join(" | ");

    // A rejected payment never touches the invoice.
    const result = await this.prisma.payment.updateMany({
      where: { id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.REJECTED, notes },
    });
    if (result.count !== 1) {
      throw new ConflictException("This payment was already processed");
    }

    await this.audit.record({
      userId: actor.id,
      action: "PAYMENT_REJECTED",
      entity: "Payment",
      entityId: id,
      details: {
        amount: fmt(payment.amount),
        reference: payment.reference ?? null,
        reason,
      },
    });
    return this.findOne(id);
  }

  // ---------- helpers ----------

  /** Next number for this year, for example RCT-2026-000003. Call while holding the receipt lock. */
  private async nextReceiptNumber(
    tx: Pick<PrismaService, "receipt">,
    now: Date,
  ): Promise<string> {
    const prefix = `RCT-${kenyaYear(now)}-`;
    const last = await tx.receipt.findFirst({
      where: { receiptNumber: { startsWith: prefix } },
      orderBy: { receiptNumber: "desc" },
      select: { receiptNumber: true },
    });
    const lastSequence = last
      ? Number(last.receiptNumber.slice(prefix.length))
      : 0;
    return `${prefix}${String(lastSequence + 1).padStart(6, "0")}`;
  }
}