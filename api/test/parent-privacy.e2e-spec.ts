import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  generateInvoices,
  invoiceIdFor,
  receiptNumber,
  recordAndVerify,
  startWorld,
} from "./utils/harness.js";
import type { TestContext } from "./utils/harness.js";

let ctx: TestContext;
let brianReceipt: string;
let faithReceipt: string;

beforeAll(async () => {
  ctx = await startWorld();
  await generateInvoices(ctx);
  // Brian (Jane's son) pays 10000 of 30000. Faith (Peter's daughter) pays her 25000 in full.
  brianReceipt = await recordAndVerify(ctx, await invoiceIdFor(ctx, "Brian"), 10000);
  faithReceipt = await recordAndVerify(ctx, await invoiceIdFor(ctx, "Faith"), 25000);
});

afterAll(async () => {
  await ctx.app.close();
});

describe("a parent sees only their own children", () => {
  it("lists exactly the parent's own children", async () => {
    const jane = await ctx.as.jane.get("/my/children").expect(200);
    const peter = await ctx.as.peter.get("/my/children").expect(200);

    expect(jane.body.map((child: { firstName: string }) => child.firstName).sort()).toEqual([
      "Brian",
      "Mary",
    ]);
    expect(peter.body.map((child: { firstName: string }) => child.firstName).sort()).toEqual(["Faith", "Old"]);
  });

  it("does not hand the parent the guardian's contact details", async () => {
    const res = await ctx.as.jane.get("/my/children").expect(200);
    expect(res.body[0]).not.toHaveProperty("guardian");
  });

  it("answers 'not found' when a parent asks for another family's child", async () => {
    await ctx.as.jane.get(`/my/children/${ctx.world.faith.id}`).expect(404);
    await ctx.as.peter.get(`/my/children/${ctx.world.brian.id}`).expect(404);
  });

  it("answers 'not found' for another family's fee account", async () => {
    await ctx.as.jane.get(`/my/children/${ctx.world.faith.id}/account`).expect(404);
    await ctx.as.peter.get(`/my/children/${ctx.world.mary.id}/account`).expect(404);
  });

  it("answers 'not found' for an id that does not exist at all", async () => {
    await ctx.as.jane.get("/my/children/00000000-0000-4000-8000-000000000000/account").expect(404);
  });

  it("shows a child's account with their own payments and receipts only", async () => {
    const res = await ctx.as.jane.get(`/my/children/${ctx.world.brian.id}/account`).expect(200);

    expect(res.body.student).toMatchObject({ firstName: "Brian", form: "FORM_3" });
    expect(res.body.totals).toEqual({
      totalFees: "30000.00",
      totalPaid: "10000.00",
      balance: "20000.00",
    });
    expect(res.body.invoices).toHaveLength(1);
    expect(res.body.invoices[0].payments).toHaveLength(1);
    expect(res.body.invoices[0].payments[0].receipt.receiptNumber).toBe(brianReceipt);
    expect(JSON.stringify(res.body)).not.toContain("Faith");
  });

  it("adds up the combined balance over the parent's own children only", async () => {
    const jane = await ctx.as.jane.get("/my/summary").expect(200);
    const peter = await ctx.as.peter.get("/my/summary").expect(200);

    // Brian 30000 + Mary 25000, with 10000 paid
    expect(jane.body.children).toHaveLength(2);
    expect(jane.body.totals).toEqual({
      totalFees: "55000.00",
      totalPaid: "10000.00",
      balance: "45000.00",
    });
    // Faith 25000, paid in full. Old Student has no invoice, so adds nothing.
    expect(peter.body.children).toHaveLength(2);
    expect(peter.body.totals).toEqual({
      totalFees: "25000.00",
      totalPaid: "25000.00",
      balance: "0.00",
    });
  });
});

describe("a parent sees only their own receipts", () => {
  it("opens the receipt of their own child's payment", async () => {
    const res = await ctx.as.jane.get(`/my/receipts/${brianReceipt}`).expect(200);

    expect(res.body.receiptNumber).toBe(brianReceipt);
    expect(res.body.student.name).toBe("Brian Kamau");
    expect(res.body.account).toEqual({
      totalFees: "30000.00",
      paidToDate: "10000.00",
      balanceAfter: "20000.00",
    });
  });

  it("answers 'not found' for another family's receipt", async () => {
    await ctx.as.jane.get(`/my/receipts/${faithReceipt}`).expect(404);
    await ctx.as.peter.get(`/my/receipts/${brianReceipt}`).expect(404);
  });

  it("keeps staff-only receipt routes closed to parents", async () => {
    await ctx.as.jane.get(`/receipts/${brianReceipt}`).expect(403);
  });

  it("lets staff open any receipt", async () => {
    await ctx.as.bursar.get(`/receipts/${brianReceipt}`).expect(200);
    await ctx.as.principal.get(`/receipts/${faithReceipt}`).expect(200);
    await ctx.as.bursar.get(`/receipts/${receiptNumber(999)}`).expect(404);
  });
});