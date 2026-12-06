import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentsService } from "./payments.service.js";

// A stand-in for a database decimal.
const dec = (value: string) => ({
  toFixed: (places: number) => Number(value).toFixed(places),
});

const actor = {
  id: "staff-1",
  email: "bursar@school.test",
  fullName: "Bursar",
  role: "BURSAR",
} as const;

const paymentRow = (overrides: Record<string, unknown> = {}) => ({
  id: "pay-1",
  amount: dec("5000"),
  method: "MPESA",
  reference: "QWE999ZZZZ",
  status: "PENDING",
  notes: null,
  createdAt: new Date("2026-12-05T08:00:00Z"),
  verifiedAt: null,
  recordedBy: { id: "staff-1", fullName: "Bursar" },
  verifiedBy: null,
  receipt: null,
  invoice: {
    id: "inv-1",
    totalAmount: dec("27500"),
    amountPaid: dec("10000"),
    status: "PARTIAL",
    term: { id: "term-3", name: "Term 3" },
    student: {
      id: "stu-1",
      admissionNumber: "2026/001",
      firstName: "Brian",
      lastName: "Kamau",
      form: "FORM_3",
      stream: { name: "West" },
    },
  },
  ...overrides,
});

// What verify() reads before it changes anything.
const pendingPayment = (overrides: Record<string, unknown> = {}) => ({
  id: "pay-1",
  status: "PENDING",
  amount: dec("5000"),
  reference: "QWE999ZZZZ",
  invoiceId: "inv-1",
  invoice: { totalAmount: dec("27500"), amountPaid: dec("10000") },
  ...overrides,
});

function setup() {
  const tx = {
    payment: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    invoice: { updateMany: vi.fn() },
    receipt: { findFirst: vi.fn(), create: vi.fn() },
    $executeRawUnsafe: vi.fn().mockResolvedValue(1),
  };
  const prisma = {
    invoice: { findUnique: vi.fn() },
    payment: { findUnique: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) =>
      callback(tx),
    ),
  };
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  const service = new PaymentsService(prisma as never, audit as never);
  return { service, prisma, tx, audit };
}

// Everything succeeds unless a test changes it.
function primeVerify(
  tx: ReturnType<typeof setup>["tx"],
  payment: unknown = pendingPayment(),
) {
  tx.payment.findUnique.mockResolvedValue(payment);
  tx.payment.updateMany.mockResolvedValue({ count: 1 });
  tx.invoice.updateMany.mockResolvedValue({ count: 1 });
  tx.receipt.findFirst.mockResolvedValue({ receiptNumber: "RCT-2026-000002" });
  tx.receipt.create.mockImplementation(
    async ({ data }: { data: { receiptNumber: string } }) => ({
      receiptNumber: data.receiptNumber,
      issuedAt: new Date("2026-12-05T09:00:00Z"),
    }),
  );
  tx.payment.findUniqueOrThrow.mockResolvedValue(
    paymentRow({ status: "VERIFIED" }),
  );
}

describe("PaymentsService.record", () => {
  const baseDto = {
    invoiceId: "inv-1",
    amount: 5000,
    method: "MPESA",
    reference: "qwe999zzzz",
  } as const;

  const invoice = (overrides: Record<string, unknown> = {}) => ({
    id: "inv-1",
    status: "PARTIAL",
    totalAmount: dec("27500"),
    amountPaid: dec("10000"),
    ...overrides,
  });

  it("rejects an unknown invoice", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findUnique.mockResolvedValue(null);

    await expect(service.record(baseDto, actor)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("rejects a payment on a fully paid invoice", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findUnique.mockResolvedValue(invoice({ status: "PAID" }));

    await expect(service.record(baseDto, actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("rejects an amount larger than the outstanding balance", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findUnique.mockResolvedValue(invoice());

    // balance is 17500.00
    await expect(
      service.record({ ...baseDto, amount: 17500.01 }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("accepts a payment equal to the outstanding balance", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findUnique.mockResolvedValue(invoice());
    prisma.payment.findUnique.mockResolvedValue(null);
    prisma.payment.create.mockResolvedValue(paymentRow());

    await expect(
      service.record({ ...baseDto, amount: 17500 }, actor),
    ).resolves.toBeDefined();
    expect(prisma.payment.create).toHaveBeenCalledTimes(1);
  });

  it("rejects a duplicate reference, ignoring letter case", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findUnique.mockResolvedValue(invoice());
    prisma.payment.findUnique.mockResolvedValue({ id: "other" });

    await expect(service.record(baseDto, actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.payment.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { reference: "QWE999ZZZZ" } }),
    );
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("creates a pending payment and writes an audit entry", async () => {
    const { service, prisma, audit } = setup();
    prisma.invoice.findUnique.mockResolvedValue(invoice());
    prisma.payment.findUnique.mockResolvedValue(null);
    prisma.payment.create.mockResolvedValue(paymentRow());

    const result = await service.record(baseDto, actor);

    expect(prisma.payment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          invoiceId: "inv-1",
          amount: "5000.00",
          method: "MPESA",
          reference: "QWE999ZZZZ",
          recordedById: "staff-1",
        }),
      }),
    );
    expect(result.amount).toBe("5000.00");
    expect(result.invoice.balance).toBe("17500.00");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "PAYMENT_RECORDED" }),
    );
  });
});

describe("PaymentsService.verify", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T09:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("marks the invoice PARTIAL and issues the next receipt number", async () => {
    const { service, tx, audit } = setup();
    primeVerify(tx);

    const result = await service.verify("pay-1", actor);

    expect(tx.invoice.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { amountPaid: "15000.00", status: "PARTIAL" },
      }),
    );
    expect(tx.receipt.create).toHaveBeenCalledWith({
      data: { receiptNumber: "RCT-2026-000003", paymentId: "pay-1" },
    });
    expect(result.receipt.receiptNumber).toBe("RCT-2026-000003");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "PAYMENT_VERIFIED" }),
    );
  });

  it("marks the invoice PAID when the balance reaches zero", async () => {
    const { service, tx } = setup();
    primeVerify(
      tx,
      pendingPayment({
        amount: dec("5000"),
        invoice: { totalAmount: dec("27500"), amountPaid: dec("22500") },
      }),
    );

    await service.verify("pay-1", actor);

    expect(tx.invoice.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { amountPaid: "27500.00", status: "PAID" },
      }),
    );
  });

  it("starts at 000001 when no receipt exists yet this year", async () => {
    const { service, tx } = setup();
    primeVerify(tx);
    tx.receipt.findFirst.mockResolvedValue(null);

    const result = await service.verify("pay-1", actor);

    expect(result.receipt.receiptNumber).toBe("RCT-2026-000001");
  });

  it("uses the Kenyan calendar year for the receipt number", async () => {
    const { service, tx } = setup();
    primeVerify(tx);
    tx.receipt.findFirst.mockResolvedValue(null);
    // 22:00 UTC on 31 December is 01:00 on 1 January in Kenya
    vi.setSystemTime(new Date("2026-12-31T22:00:00Z"));

    const result = await service.verify("pay-1", actor);

    expect(result.receipt.receiptNumber).toBe("RCT-2027-000001");
  });

  it("refuses a payment that is not pending", async () => {
    const { service, tx } = setup();
    primeVerify(tx, pendingPayment({ status: "VERIFIED" }));

    await expect(service.verify("pay-1", actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.payment.updateMany).not.toHaveBeenCalled();
    expect(tx.invoice.updateMany).not.toHaveBeenCalled();
    expect(tx.receipt.create).not.toHaveBeenCalled();
  });

  it("refuses an unknown payment", async () => {
    const { service, tx } = setup();
    primeVerify(tx, null);

    await expect(service.verify("pay-1", actor)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("refuses a payment larger than the balance at verification time", async () => {
    const { service, tx } = setup();
    primeVerify(
      tx,
      pendingPayment({
        amount: dec("20000"),
        invoice: { totalAmount: dec("27500"), amountPaid: dec("10000") },
      }),
    );

    await expect(service.verify("pay-1", actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.invoice.updateMany).not.toHaveBeenCalled();
    expect(tx.receipt.create).not.toHaveBeenCalled();
  });

  it("does nothing when another request claimed the payment first", async () => {
    const { service, tx } = setup();
    primeVerify(tx);
    tx.payment.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.verify("pay-1", actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.invoice.updateMany).not.toHaveBeenCalled();
    expect(tx.receipt.create).not.toHaveBeenCalled();
  });

  it("fails when the invoice changed during verification", async () => {
    const { service, tx } = setup();
    primeVerify(tx);
    tx.invoice.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.verify("pay-1", actor)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.receipt.create).not.toHaveBeenCalled();
  });
});

describe("PaymentsService.reject", () => {
  it("rejects a pending payment and never touches the invoice", async () => {
    const { service, prisma, audit } = setup();
    prisma.payment.findUnique
      .mockResolvedValueOnce({
        id: "pay-1",
        status: "PENDING",
        notes: null,
        reference: "QWE999ZZZZ",
        amount: dec("5000"),
      })
      .mockResolvedValueOnce(paymentRow({ status: "REJECTED" }));
    prisma.payment.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.reject(
      "pay-1",
      { reason: "Wrong reference" },
      actor,
    );

    expect(prisma.payment.updateMany).toHaveBeenCalledWith({
      where: { id: "pay-1", status: "PENDING" },
      data: { status: "REJECTED", notes: "Rejected: Wrong reference" },
    });
    expect(result.status).toBe("REJECTED");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "PAYMENT_REJECTED" }),
    );
    // the mock invoice client has no update methods at all: rejecting must not need them
    expect(prisma.invoice).not.toHaveProperty("updateMany");
  });

  it("refuses to reject a payment that is already verified", async () => {
    const { service, prisma } = setup();
    prisma.payment.findUnique.mockResolvedValue({
      id: "pay-1",
      status: "VERIFIED",
      notes: null,
      reference: null,
      amount: dec("5000"),
    });

    await expect(
      service.reject("pay-1", { reason: "Too late" }, actor),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.payment.updateMany).not.toHaveBeenCalled();
  });
});