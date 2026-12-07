import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { ReportsService } from "./reports.service.js";

// A stand-in for a database decimal.
const dec = (value: string) => ({
  toFixed: (places: number) => Number(value).toFixed(places),
});

const term = {
  id: "term-3",
  name: "Term 3",
  dueDate: new Date("2026-09-30T00:00:00Z"),
  academicYear: { name: "2026" },
};

function invoice(
  total: string,
  paid: string,
  status: string,
  form: string,
  streamId: string,
  streamName: string,
) {
  return {
    totalAmount: dec(total),
    amountPaid: dec(paid),
    status,
    dueDate: new Date("2026-09-30T00:00:00Z"),
    student: { form, stream: { id: streamId, name: streamName } },
  };
}

function setup() {
  const prisma = {
    term: { findUnique: vi.fn() },
    invoice: { findMany: vi.fn() },
    payment: { findMany: vi.fn(), count: vi.fn() },
  };
  return { service: new ReportsService(prisma as never), prisma };
}

describe("ReportsService.summary", () => {
  it("refuses an unknown term", async () => {
    const { service, prisma } = setup();
    prisma.term.findUnique.mockResolvedValue(null);

    await expect(service.summary("missing")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.invoice.findMany).not.toHaveBeenCalled();
  });

  it("builds the report for the chosen term", async () => {
    const { service, prisma } = setup();
    prisma.term.findUnique.mockResolvedValue(term);
    prisma.invoice.findMany.mockResolvedValue([
      invoice("29000", "10000", "PARTIAL", "FORM_3", "s-west", "West"),
      invoice("27500", "0", "UNPAID", "FORM_1", "s-east", "East"),
    ]);
    prisma.payment.findMany.mockResolvedValue([{ method: "CASH", amount: dec("10000") }]);
    prisma.payment.count.mockResolvedValue(2);

    const report = await service.summary("term-3", new Date("2026-12-06T05:00:00Z"));

    expect(report.term).toMatchObject({ id: "term-3", name: "Term 3", academicYear: "2026" });
    expect(report.pendingPayments).toBe(2);
    expect(report.totals).toMatchObject({
      invoices: 2,
      totalFees: "56500.00",
      collected: "10000.00",
      outstanding: "46500.00",
      collectionRate: 17.7,
    });
    expect(report.totals.overdue).toEqual({ count: 2, amount: "46500.00" });
    expect(report.byForm.map((group) => group.form)).toEqual(["FORM_1", "FORM_3"]);
    expect(report.collectionsByMethod).toEqual([
      { method: "CASH", count: 1, amount: "10000.00", share: 100 },
    ]);
  });

  it("asks only for this term's invoices and for verified and pending payments", async () => {
    const { service, prisma } = setup();
    prisma.term.findUnique.mockResolvedValue(term);
    prisma.invoice.findMany.mockResolvedValue([]);
    prisma.payment.findMany.mockResolvedValue([]);
    prisma.payment.count.mockResolvedValue(0);

    await service.summary("term-3");

    expect(prisma.invoice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { termId: "term-3" } }),
    );
    expect(prisma.payment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "VERIFIED", invoice: { termId: "term-3" } },
      }),
    );
    expect(prisma.payment.count).toHaveBeenCalledWith({
      where: { status: "PENDING", invoice: { termId: "term-3" } },
    });
  });

  it("uses the Kenyan date to decide what is overdue", async () => {
    const { service, prisma } = setup();
    prisma.term.findUnique.mockResolvedValue(term);
    prisma.invoice.findMany.mockResolvedValue([
      {
        ...invoice("100", "0", "UNPAID", "FORM_1", "s-east", "East"),
        dueDate: new Date("2026-12-31T00:00:00Z"),
      },
    ]);
    prisma.payment.findMany.mockResolvedValue([]);
    prisma.payment.count.mockResolvedValue(0);

    // 20:00 UTC on 31 December is still 31 December in Kenya: not overdue yet
    const before = await service.summary("term-3", new Date("2026-12-31T20:00:00Z"));
    // 22:00 UTC is already 1 January in Kenya: now overdue
    const after = await service.summary("term-3", new Date("2026-12-31T22:00:00Z"));

    expect(before.totals.overdue.count).toBe(0);
    expect(after.totals.overdue.count).toBe(1);
  });
});