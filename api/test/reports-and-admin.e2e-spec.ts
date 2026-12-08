import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  PASSWORD,
  generateInvoices,
  invoiceIdFor,
  login,
  recordAndVerify,
  recordPayment,
  startWorld,
} from "./utils/harness.js";
import type { TestContext } from "./utils/harness.js";

let ctx: TestContext;

beforeAll(async () => {
  ctx = await startWorld();
  await generateInvoices(ctx);
});

afterAll(async () => {
  await ctx.app.close();
});

describe("the fee collection report", () => {
  const summary = (who: "principal" | "bursar" | "admin" | "jane" = "principal") =>
    ctx.as[who].get(`/reports/summary?termId=${ctx.world.term.id}`);

  beforeAll(async () => {
    // Brian pays 10000 of 30000 by cash. A second payment is left pending.
    await recordAndVerify(ctx, await invoiceIdFor(ctx, "Brian"), 10000);
    await recordPayment(ctx, await invoiceIdFor(ctx, "Mary"), 500, "MPESA", "pending-1");
  });

  it("adds up fees, collections and arrears exactly", async () => {
    const { body } = await summary().expect(200);

    expect(body.term).toMatchObject({ name: "Term 1", academicYear: "2020" });
    expect(body.totals).toMatchObject({
      invoices: 3,
      totalFees: "80000.00",
      collected: "10000.00",
      outstanding: "70000.00",
      collectionRate: 12.5,
      statusCounts: { paid: 0, partial: 1, unpaid: 2 },
      overdue: { count: 3, amount: "70000.00" },
    });
    expect(body.pendingPayments).toBe(1);
  });

  it("breaks the figures down by form and by stream", async () => {
    const { body } = await summary().expect(200);

    expect(body.byForm).toMatchObject([
      { form: "FORM_1", invoices: 2, totalFees: "50000.00", collected: "0.00" },
      { form: "FORM_3", invoices: 1, totalFees: "30000.00", collected: "10000.00", collectionRate: 33.3 },
    ]);
    expect(body.byStream).toMatchObject([
      { stream: "East", invoices: 1, totalFees: "25000.00", collected: "0.00" },
      { stream: "West", invoices: 2, totalFees: "55000.00", collected: "10000.00", collectionRate: 18.2 },
    ]);
    expect(body.byClass).toHaveLength(3);
    expect(body.collectionsByMethod).toEqual([
      { method: "CASH", count: 1, amount: "10000.00", share: 100 },
    ]);
  });

  it("lets the principal, bursar and admin read it, and nobody else", async () => {
    await summary("principal").expect(200);
    await summary("bursar").expect(200);
    await summary("admin").expect(200);
    await summary("jane").expect(403);
    await ctx.as.nobody.get(`/reports/summary?termId=${ctx.world.term.id}`).expect(401);
  });

  it("checks the term id", async () => {
    await ctx.as.principal.get("/reports/summary").expect(400);
    await ctx.as.principal.get("/reports/summary?termId=not-an-id").expect(400);
    await ctx.as.principal
      .get("/reports/summary?termId=00000000-0000-4000-8000-000000000000")
      .expect(404);
  });
});

describe("managing accounts", () => {
  let aliceId: string;

  it("creates a staff account that can sign in, without exposing the password", async () => {
    const res = await ctx.as.admin
      .post("/users")
      .send({ email: "alice@test.local", fullName: "Alice Wambui", role: "BURSAR", password: "Clerk2026" })
      .expect(201);

    aliceId = res.body.id as string;
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
    await login(ctx.app, "alice@test.local", "Clerk2026").expect(200);
  });

  it("refuses a duplicate email, a weak password and a parent role", async () => {
    const attempt = (body: Record<string, unknown>) =>
      ctx.as.admin.post("/users").send({
        email: "new@test.local",
        fullName: "New Person",
        role: "BURSAR",
        password: "Clerk2026",
        ...body,
      });

    await attempt({ email: "alice@test.local" }).expect(409);
    await attempt({ password: "short" }).expect(400);
    await attempt({ password: "onlyletters" }).expect(400);
    await attempt({ role: "PARENT" }).expect(400);
  });

  it("stops the admin from locking themselves out", async () => {
    await ctx.as.admin
      .patch(`/users/${ctx.world.admin.id}/status`)
      .send({ isActive: false })
      .expect(400);
    await ctx.as.admin
      .patch(`/users/${ctx.world.admin.id}`)
      .send({ role: "BURSAR" })
      .expect(400);
  });

  it("never turns a parent into a staff member", async () => {
    await ctx.as.admin
      .patch(`/users/${ctx.world.jane.id}`)
      .send({ role: "BURSAR" })
      .expect(400);
  });

  it("deactivates an account at once and can restore it", async () => {
    const token = (await login(ctx.app, "alice@test.local", "Clerk2026").expect(200)).body
      .accessToken as string;
    await ctx.withToken(token).get("/auth/me").expect(200);

    await ctx.as.admin.patch(`/users/${aliceId}/status`).send({ isActive: false }).expect(200);
    await ctx.withToken(token).get("/auth/me").expect(401);
    await login(ctx.app, "alice@test.local", "Clerk2026").expect(401);

    await ctx.as.admin.patch(`/users/${aliceId}/status`).send({ isActive: true }).expect(200);
    await login(ctx.app, "alice@test.local", "Clerk2026").expect(200);
  });

  it("resets a password so the old one stops working", async () => {
    await ctx.as.admin.patch(`/users/${aliceId}/password`).send({ newPassword: "weak" }).expect(400);
    await ctx.as.admin
      .patch(`/users/${aliceId}/password`)
      .send({ newPassword: "Fresh2026Pass" })
      .expect(200);

    await login(ctx.app, "alice@test.local", "Clerk2026").expect(401);
    await login(ctx.app, "alice@test.local", "Fresh2026Pass").expect(200);
  });

  it("lets the bursar register a parent who can then sign in", async () => {
    const res = await ctx.as.bursar
      .post("/parents")
      .send({ email: "lucy@test.local", fullName: "Lucy Mwende", password: "Parent2026" })
      .expect(201);

    expect(res.body.email).toBe("lucy@test.local");
    await login(ctx.app, "lucy@test.local", "Parent2026").expect(200);

    const parents = await ctx.as.admin.get("/users?role=PARENT").expect(200);
    expect(parents.body.map((user: { email: string }) => user.email)).toContain("lucy@test.local");
  });

  it("keeps a record of every important action, for the admin only", async () => {
    const res = await ctx.as.admin.get("/audit-logs?limit=100").expect(200);
    const actions = res.body.map((entry: { action: string }) => entry.action);

    expect(actions).toEqual(
      expect.arrayContaining([
        "USER_CREATED",
        "USER_DEACTIVATED",
        "USER_ACTIVATED",
        "PASSWORD_RESET",
        "PARENT_REGISTERED",
        "PAYMENT_RECORDED",
        "PAYMENT_VERIFIED",
        "INVOICES_GENERATED",
      ]),
    );
    expect(res.body[0].user.fullName).toEqual(expect.any(String));

    await ctx.as.admin.get("/audit-logs?limit=500").expect(400);
    await ctx.as.bursar.get("/audit-logs").expect(403);
  });
});

describe("the school calendar", () => {
  let yearId: string;

  it("adds an academic year and a term inside it", async () => {
    const year = await ctx.as.admin
      .post("/academic-years")
      .send({ name: "2030", startDate: "2030-01-07", endDate: "2030-11-22" })
      .expect(201);
    yearId = year.body.id as string;

    await ctx.as.admin
      .post(`/academic-years/${yearId}/terms`)
      .send({ name: "Term 1", startDate: "2030-01-07", endDate: "2030-04-05", dueDate: "2030-01-31" })
      .expect(201);
  });

  it("refuses a duplicate year, a term outside its year and a due date outside its term", async () => {
    await ctx.as.admin
      .post("/academic-years")
      .send({ name: "2030", startDate: "2030-01-07", endDate: "2030-11-22" })
      .expect(409);

    await ctx.as.admin
      .post(`/academic-years/${yearId}/terms`)
      .send({ name: "Term 9", startDate: "2029-12-01", endDate: "2030-03-01", dueDate: "2030-01-15" })
      .expect(400);

    await ctx.as.admin
      .post(`/academic-years/${yearId}/terms`)
      .send({ name: "Term 2", startDate: "2030-05-06", endDate: "2030-08-09", dueDate: "2030-09-30" })
      .expect(400);
  });

  it("adds a stream, but never a duplicate of one that exists", async () => {
    await ctx.as.admin.post("/streams").send({ name: "Central" }).expect(201);
    await ctx.as.admin.post("/streams").send({ name: "central" }).expect(409);
  });

  it("lets every signed-in user read the calendar and the streams", async () => {
    await ctx.as.jane.get("/academic-years").expect(200);
    await ctx.as.jane.get("/streams").expect(200);
    await login(ctx.app, "jane@test.local", PASSWORD).expect(200);
  });
});