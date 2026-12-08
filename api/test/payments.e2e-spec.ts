import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addMoney, toCents } from "../src/common/money.js";
import {
  generateInvoices,
  invoiceIdFor,
  receiptNumber,
  recordAndVerify,
  recordPayment,
  startWorld,
  verifyPayment,
} from "./utils/harness.js";
import type { TestContext } from "./utils/harness.js";

let ctx: TestContext;
let brianInvoice: string;
let maryInvoice: string;
let faithInvoice: string;
let firstPaymentId: string;

beforeAll(async () => {
  ctx = await startWorld();
  await generateInvoices(ctx);
  brianInvoice = await invoiceIdFor(ctx, "Brian");
  maryInvoice = await invoiceIdFor(ctx, "Mary");
  faithInvoice = await invoiceIdFor(ctx, "Faith");
});

afterAll(async () => {
  await ctx.app.close();
});

const invoice = async (id: string) => (await ctx.as.bursar.get(`/invoices/${id}`).expect(200)).body;

describe("recording a payment", () => {
  it("starts as pending and leaves the balance alone", async () => {
    const res = await ctx.as.bursar
      .post("/payments")
      .send({ invoiceId: brianInvoice, amount: 10000, method: "CASH", reference: "cash-1" })
      .expect(201);

    firstPaymentId = res.body.id as string;
    expect(res.body).toMatchObject({ status: "PENDING", amount: "10000.00", reference: "CASH-1" });
    expect(res.body.invoice.balance).toBe("30000.00");

    const stored = await invoice(brianInvoice);
    expect(stored).toMatchObject({ amountPaid: "0.00", status: "UNPAID" });
  });

  it("refuses a duplicate reference, whatever the letter case", async () => {
    await ctx.as.bursar
      .post("/payments")
      .send({ invoiceId: brianInvoice, amount: 100, method: "MPESA", reference: "Cash-1" })
      .expect(409);
  });

  it("needs a reference for M-Pesa and bank transfers", async () => {
    await ctx.as.bursar
      .post("/payments")
      .send({ invoiceId: brianInvoice, amount: 100, method: "MPESA" })
      .expect(400);
    await ctx.as.bursar
      .post("/payments")
      .send({ invoiceId: brianInvoice, amount: 100, method: "BANK_TRANSFER" })
      .expect(400);
  });

  it("refuses invalid amounts and methods", async () => {
    const attempt = (body: Record<string, unknown>) =>
      ctx.as.bursar.post("/payments").send({ invoiceId: brianInvoice, method: "CASH", ...body });

    await attempt({ amount: -50 }).expect(400);
    await attempt({ amount: 0 }).expect(400);
    await attempt({ amount: 100.123 }).expect(400);
    await attempt({ amount: "abc" }).expect(400);
    await attempt({ amount: 100, method: "BITCOIN" }).expect(400);
  });

  it("refuses a payment above the balance", async () => {
    // Brian owes 30000.00
    await ctx.as.bursar
      .post("/payments")
      .send({ invoiceId: brianInvoice, amount: 30000.01, method: "CASH" })
      .expect(400);
  });

  it("refuses an unknown invoice", async () => {
    await ctx.as.bursar
      .post("/payments")
      .send({
        invoiceId: "00000000-0000-4000-8000-000000000000",
        amount: 100,
        method: "CASH",
      })
      .expect(400);
  });
});

describe("verifying a payment", () => {
  it("updates the balance and status and issues the first receipt", async () => {
    const receipt = await verifyPayment(ctx, firstPaymentId);
    expect(receipt).toBe(receiptNumber(1));

    const stored = await invoice(brianInvoice);
    expect(stored).toMatchObject({ amountPaid: "10000.00", status: "PARTIAL", balance: "20000.00" });
  });

  it("cannot be verified twice, and changes nothing the second time", async () => {
    await ctx.as.bursar.post(`/payments/${firstPaymentId}/verify`).expect(409);

    const stored = await invoice(brianInvoice);
    expect(stored.amountPaid).toBe("10000.00");
    expect(await ctx.prisma.receipt.count()).toBe(1);
  });

  it("shows the account position on the receipt", async () => {
    const res = await ctx.as.bursar.get(`/receipts/${receiptNumber(1)}`).expect(200);

    expect(res.body.account).toEqual({
      totalFees: "30000.00",
      paidToDate: "10000.00",
      balanceAfter: "20000.00",
    });
    expect(res.body.payment).toMatchObject({ amount: "10000.00", reference: "CASH-1" });
  });

  it("refuses to verify a payment that does not exist", async () => {
    await ctx.as.bursar
      .post("/payments/00000000-0000-4000-8000-000000000000/verify")
      .expect(404);
  });
});

describe("rejecting a payment", () => {
  it("never changes the balance, and a rejected payment cannot be verified", async () => {
    const payment = await recordPayment(ctx, brianInvoice, 1000, "MPESA", "mp-1");

    await ctx.as.bursar.post(`/payments/${payment.id}/reject`).send({}).expect(400);

    const res = await ctx.as.bursar
      .post(`/payments/${payment.id}/reject`)
      .send({ reason: "Wrong reference" })
      .expect(200);
    expect(res.body.status).toBe("REJECTED");
    expect(res.body.notes).toContain("Wrong reference");

    expect((await invoice(brianInvoice)).amountPaid).toBe("10000.00");
    await ctx.as.bursar.post(`/payments/${payment.id}/verify`).expect(409);
    await ctx.as.bursar.post(`/payments/${payment.id}/reject`).send({ reason: "Again" }).expect(409);
  });

  it("cannot reject a payment that was already verified", async () => {
    await ctx.as.bursar
      .post(`/payments/${firstPaymentId}/reject`)
      .send({ reason: "Too late" })
      .expect(409);
  });

  it("lists rejected and pending payments separately", async () => {
    const rejected = await ctx.as.bursar.get("/payments?status=REJECTED").expect(200);
    const pending = await ctx.as.bursar.get("/payments?status=PENDING").expect(200);

    expect(rejected.body.total).toBe(1);
    expect(pending.body.total).toBe(0);
  });
});

describe("money stays exact", () => {
  it("adds cents without floating-point errors", async () => {
    expect(await recordAndVerify(ctx, maryInvoice, 1000.1)).toBe(receiptNumber(2));
    expect(await recordAndVerify(ctx, maryInvoice, 2000.2)).toBe(receiptNumber(3));

    // 25000.00 - 3000.30
    expect(await invoice(maryInvoice)).toMatchObject({
      amountPaid: "3000.30",
      balance: "21999.70",
      status: "PARTIAL",
    });
  });
});

describe("paying in full", () => {
  it("marks the invoice paid and then refuses any further payment", async () => {
    expect(await recordAndVerify(ctx, brianInvoice, 20000)).toBe(receiptNumber(4));

    expect(await invoice(brianInvoice)).toMatchObject({
      amountPaid: "30000.00",
      balance: "0.00",
      status: "PAID",
    });
    await ctx.as.bursar
      .post("/payments")
      .send({ invoiceId: brianInvoice, amount: 1, method: "CASH" })
      .expect(409);
  });

  it("hands out receipt numbers in order, with none repeated or skipped", async () => {
    const receipts = await ctx.prisma.receipt.findMany({ orderBy: { receiptNumber: "asc" } });
    expect(receipts.map((receipt) => receipt.receiptNumber)).toEqual([
      receiptNumber(1),
      receiptNumber(2),
      receiptNumber(3),
      receiptNumber(4),
    ]);
  });
});

describe("two requests at the same moment", () => {
  const verify = (id: string) => ctx.as.bursar.post(`/payments/${id}/verify`);

  it("lets only one of two simultaneous verifications of the same payment win", async () => {
    const payment = await recordPayment(ctx, faithInvoice, 5000, "MPESA", "race-1");

    const [first, second] = await Promise.all([verify(payment.id), verify(payment.id)]);

    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect((await invoice(faithInvoice)).amountPaid).toBe("5000.00");
    expect(await ctx.prisma.receipt.count({ where: { paymentId: payment.id } })).toBe(1);
  });

  it("never loses or double counts money when two payments are verified together", async () => {
    const a = await recordPayment(ctx, faithInvoice, 5000, "MPESA", "race-2");
    const b = await recordPayment(ctx, faithInvoice, 5000, "MPESA", "race-3");

    const answers = await Promise.all([verify(a.id), verify(b.id)]);
    // One of them may be told to try again, but never anything else.
    for (const answer of answers) {
      expect([200, 409]).toContain(answer.status);
    }
    expect(answers.some((answer) => answer.status === 200)).toBe(true);

    for (const payment of [a, b]) {
      const stored = await ctx.prisma.payment.findUnique({ where: { id: payment.id } });
      if (stored?.status === "PENDING") {
        await verify(payment.id).expect(200);
      }
    }

    // 5000 + 5000 + 5000, and one receipt for each of the three payments
    expect((await invoice(faithInvoice)).amountPaid).toBe("15000.00");
    const receipts = await ctx.prisma.receipt.findMany({ orderBy: { receiptNumber: "asc" } });
    expect(receipts).toHaveLength(7);
    expect(new Set(receipts.map((receipt) => receipt.receiptNumber)).size).toBe(7);
  });
});

describe("the books balance", () => {
  it("keeps every invoice equal to the sum of its verified payments", async () => {
    const invoices = await ctx.prisma.invoice.findMany({ include: { payments: true } });
    expect(invoices.length).toBeGreaterThan(0);

    for (const stored of invoices) {
      const verified = stored.payments
        .filter((payment) => payment.status === "VERIFIED")
        .map((payment) => payment.amount.toFixed(2));
      expect(stored.amountPaid.toFixed(2)).toBe(addMoney(verified));

      const paid = toCents(stored.amountPaid.toFixed(2));
      const total = toCents(stored.totalAmount.toFixed(2));
      const expected = paid === 0 ? "UNPAID" : paid >= total ? "PAID" : "PARTIAL";
      expect(stored.status).toBe(expected);
    }
  });
});