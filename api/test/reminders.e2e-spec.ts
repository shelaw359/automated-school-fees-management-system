import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { generateInvoices, invoiceIdFor, recordAndVerify, startWorld } from "./utils/harness.js";
import type { TestContext } from "./utils/harness.js";

let ctx: TestContext;

beforeAll(async () => {
  ctx = await startWorld();
  await generateInvoices(ctx);
});

afterAll(async () => {
  await ctx.app.close();
});

const preview = async () => (await ctx.as.bursar.get("/reminders/preview").expect(200)).body;

describe("who is due a reminder", () => {
  it("groups each parent's overdue invoices into one entry with a combined total", async () => {
    const result = await preview();

    expect(result).toMatchObject({
      mode: "console",
      intervalDays: 7,
      totalParents: 2,
      totalInvoices: 3,
      totalOutstanding: "80000.00",
    });
    expect(result.parents.map((entry: { parent: { fullName: string } }) => entry.parent.fullName)).toEqual([
      "Jane Kamau",
      "Peter Otieno",
    ]);
    expect(result.parents[0].total).toBe("55000.00");
    expect(
      result.parents[0].invoices.map((invoice: { student: { name: string } }) => invoice.student.name),
    ).toEqual(["Brian Kamau", "Mary Kamau"]);
  });

  it("lets the principal look but not send", async () => {
    await ctx.as.principal.get("/reminders/preview").expect(200);
    await ctx.as.principal.post("/reminders/run").expect(403);
  });
});

describe("sending reminders", () => {
  it("reminds each parent once and records every invoice", async () => {
    const res = await ctx.as.bursar.post("/reminders/run").expect(200);

    expect(res.body).toMatchObject({
      trigger: "MANUAL",
      mode: "console",
      parentsReminded: 2,
      remindersSent: 3,
      failed: 0,
    });
    const logs = await ctx.prisma.reminderLog.findMany();
    expect(logs).toHaveLength(3);
    expect(logs.every((log) => log.status === "SENT" && log.channel === "CONSOLE")).toBe(true);
  });

  it("does not remind anyone again within the week", async () => {
    expect((await preview()).totalParents).toBe(0);

    const res = await ctx.as.bursar.post("/reminders/run").expect(200);
    expect(res.body).toMatchObject({ parentsReminded: 0, remindersSent: 0 });
    expect(await ctx.prisma.reminderLog.count()).toBe(3);
  });

  it("shows the history to staff", async () => {
    const res = await ctx.as.principal.get("/reminders").expect(200);
    expect(res.body.total).toBe(3);
    expect(res.body.data[0].invoice.student.guardian).toHaveProperty("fullName");
  });

  it("shows each parent only the reminders about their own children", async () => {
    const jane = await ctx.as.jane.get("/my/reminders").expect(200);
    const peter = await ctx.as.peter.get("/my/reminders").expect(200);

    expect(
      jane.body.map((item: { invoice: { student: { firstName: string } } }) => item.invoice.student.firstName).sort(),
    ).toEqual(["Brian", "Mary"]);
    expect(
      peter.body.map((item: { invoice: { student: { firstName: string } } }) => item.invoice.student.firstName),
    ).toEqual(["Faith"]);
  });
});

describe("after the week has passed", () => {
  it("reminds again once the last reminder is more than seven days old", async () => {
    await ctx.prisma.reminderLog.updateMany({
      data: { sentAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) },
    });

    const result = await preview();
    expect(result.totalParents).toBe(2);
    expect(result.totalInvoices).toBe(3);
  });

  it("stops reminding a parent whose child has paid in full", async () => {
    await recordAndVerify(ctx, await invoiceIdFor(ctx, "Faith"), 25000);

    const result = await preview();
    expect(result.totalParents).toBe(1);
    expect(result.parents[0].parent.fullName).toBe("Jane Kamau");
  });

  it("does not remind a parent whose account is deactivated", async () => {
    await ctx.prisma.user.update({ where: { id: ctx.world.jane.id }, data: { isActive: false } });
    expect((await preview()).totalParents).toBe(0);

    await ctx.prisma.user.update({ where: { id: ctx.world.jane.id }, data: { isActive: true } });
    expect((await preview()).totalParents).toBe(1);
  });

  it("does not remind about an inactive student", async () => {
    await ctx.prisma.student.update({
      where: { id: ctx.world.brian.id },
      data: { status: "INACTIVE" },
    });
    const result = await preview();
    expect(result.totalInvoices).toBe(1);
    expect(result.parents[0].invoices[0].student.name).toBe("Mary Kamau");

    await ctx.prisma.student.update({
      where: { id: ctx.world.brian.id },
      data: { status: "ACTIVE" },
    });
  });
});

describe("the scheduler key", () => {
  it("refuses a missing or wrong key", async () => {
    await ctx.as.nobody.post("/reminders/run-scheduled").expect(401);
    await ctx.as.nobody.post("/reminders/run-scheduled").set("x-cron-secret", "wrong-key").expect(401);
  });

  it("runs the reminders when the key is right, and records who ran them", async () => {
    const res = await ctx.as.nobody
      .post("/reminders/run-scheduled")
      .set("x-cron-secret", "e2e-cron-secret")
      .expect(200);

    expect(res.body).toMatchObject({ trigger: "SCHEDULED", parentsReminded: 1, remindersSent: 2 });

    const log = await ctx.prisma.auditLog.findFirst({
      where: { action: "REMINDERS_RUN" },
      orderBy: { createdAt: "desc" },
    });
    expect(log?.userId).toBeNull();
    expect((log?.details as { trigger?: string } | null)?.trigger).toBe("SCHEDULED");
  });
});