import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startWorld } from "./utils/harness.js";
import type { TestContext } from "./utils/harness.js";

let ctx: TestContext;
let formOneStructureId: string;
let newStudentId: string;

beforeAll(async () => {
  // No fee structures yet: this file creates them through the API.
  ctx = await startWorld({ feeStructures: false });
});

afterAll(async () => {
  await ctx.app.close();
});

const generate = (body: Record<string, unknown>) =>
  ctx.as.bursar.post("/invoices/generate").send({ termId: ctx.world.term.id, ...body });

describe("fee structures", () => {
  it("refuses to create invoices before any fees are set", async () => {
    const res = await generate({}).expect(400);
    expect(res.body.message).toMatch(/No fee structure/);
  });

  it("creates a fee structure with an exact total", async () => {
    const res = await ctx.as.bursar
      .post("/fee-structures")
      .send({
        form: "FORM_1",
        termId: ctx.world.term.id,
        items: [
          { name: "Tuition", amount: 20000 },
          { name: "Activities", amount: 5000.5 },
        ],
      })
      .expect(201);

    formOneStructureId = res.body.id as string;
    expect(res.body.total).toBe("25000.50");
    expect(res.body.items.map((item: { amount: string }) => item.amount)).toEqual([
      "5000.50",
      "20000.00",
    ]);
  });

  it("refuses a second structure for the same form and term", async () => {
    await ctx.as.bursar
      .post("/fee-structures")
      .send({ form: "FORM_1", termId: ctx.world.term.id, items: [{ name: "Tuition", amount: 1 }] })
      .expect(409);
  });

  it("refuses bad fee items", async () => {
    const attempt = (items: unknown) =>
      ctx.as.bursar.post("/fee-structures").send({ form: "FORM_2", termId: ctx.world.term.id, items });

    await attempt([]).expect(400);
    await attempt([{ name: "Tuition", amount: 1000.123 }]).expect(400);
    await attempt([{ name: "Tuition", amount: -5 }]).expect(400);
    await attempt([
      { name: "Tuition", amount: 1000 },
      { name: "tuition", amount: 2000 },
    ]).expect(400);
  });

  it("refuses an unknown term", async () => {
    await ctx.as.bursar
      .post("/fee-structures")
      .send({
        form: "FORM_2",
        termId: "00000000-0000-4000-8000-000000000000",
        items: [{ name: "Tuition", amount: 1000 }],
      })
      .expect(400);
  });

  it("allows the fees to change while no invoices exist", async () => {
    const res = await ctx.as.bursar
      .put(`/fee-structures/${formOneStructureId}/items`)
      .send({
        items: [
          { name: "Tuition", amount: 21000 },
          { name: "Activities", amount: 5000.5 },
        ],
      })
      .expect(200);

    expect(res.body.total).toBe("26000.50");
  });

  it("lets the principal read fees but not change them", async () => {
    await ctx.as.principal.get("/fee-structures").expect(200);
    await ctx.as.principal
      .put(`/fee-structures/${formOneStructureId}/items`)
      .send({ items: [{ name: "Tuition", amount: 1 }] })
      .expect(403);
  });
});

describe("creating invoices", () => {
  it("refuses a form that has no fee structure", async () => {
    await generate({ form: "FORM_3" }).expect(400);
  });

  it("creates one invoice per active student and skips forms without fees", async () => {
    await ctx.as.bursar
      .post("/fee-structures")
      .send({
        form: "FORM_3",
        termId: ctx.world.term.id,
        items: [{ name: "Tuition", amount: 30000 }],
      })
      .expect(201);

    const res = await generate({}).expect(201);

    // Brian (Form 3), Mary and Faith (Form 1). The inactive student gets nothing.
    expect(res.body).toMatchObject({ created: 3, skipped: 0, formsWithoutFeeStructure: ["FORM_2"] });

    const list = await ctx.as.bursar.get(`/invoices?termId=${ctx.world.term.id}`).expect(200);
    expect(list.body.total).toBe(3);
    const totals = Object.fromEntries(
      list.body.data.map((invoice: { student: { firstName: string }; totalAmount: string }) => [
        invoice.student.firstName,
        invoice.totalAmount,
      ]),
    );
    expect(totals).toEqual({ Brian: "30000.00", Mary: "26000.50", Faith: "26000.50" });
  });

  it("never gives the inactive student an invoice", async () => {
    const res = await ctx.as.bursar.get("/invoices?search=Student").expect(200);
    expect(res.body.total).toBe(0);
  });

  it("does not create duplicates when run again", async () => {
    const res = await generate({}).expect(201);
    expect(res.body).toMatchObject({ created: 0, skipped: 3 });
  });

  it("locks the fees once invoices exist", async () => {
    const res = await ctx.as.bursar
      .put(`/fee-structures/${formOneStructureId}/items`)
      .send({ items: [{ name: "Tuition", amount: 1 }] })
      .expect(409);

    expect(res.body.message).toMatch(/Invoices have already been generated/);
  });

  it("creates an invoice for a student registered later, and only for that student", async () => {
    const res = await ctx.as.bursar
      .post("/students")
      .send({
        admissionNumber: "2026/010",
        firstName: "Late",
        lastName: "Joiner",
        form: "FORM_1",
        streamId: ctx.world.east.id,
        guardianId: ctx.world.peter.id,
      })
      .expect(201);
    newStudentId = res.body.id as string;

    const run = await generate({}).expect(201);
    expect(run.body).toMatchObject({ created: 1, skipped: 3 });
  });
});

describe("registering students", () => {
  it("refuses a duplicate admission number", async () => {
    await ctx.as.bursar
      .post("/students")
      .send({
        admissionNumber: "2026/001",
        firstName: "Copy",
        lastName: "Cat",
        form: "FORM_1",
        streamId: ctx.world.east.id,
        guardianId: ctx.world.jane.id,
      })
      .expect(409);
  });

  it("refuses a guardian who is not a parent", async () => {
    await ctx.as.bursar
      .post("/students")
      .send({
        admissionNumber: "2026/011",
        firstName: "Wrong",
        lastName: "Guardian",
        form: "FORM_1",
        streamId: ctx.world.east.id,
        guardianId: ctx.world.bursar.id,
      })
      .expect(400);
  });

  it("refuses an unknown stream and an invalid form", async () => {
    const base = {
      admissionNumber: "2026/012",
      firstName: "Bad",
      lastName: "Input",
      form: "FORM_1",
      streamId: ctx.world.east.id,
      guardianId: ctx.world.jane.id,
    };
    await ctx.as.bursar
      .post("/students")
      .send({ ...base, streamId: "00000000-0000-4000-8000-000000000000" })
      .expect(400);
    await ctx.as.bursar.post("/students").send({ ...base, form: "FORM_4" }).expect(400);
  });

  it("keeps a student's stream permanent, even if one is sent", async () => {
    const res = await ctx.as.bursar
      .patch(`/students/${ctx.world.brian.id}`)
      .send({ streamId: ctx.world.east.id, firstName: "Brian" })
      .expect(200);

    expect(res.body.stream.name).toBe("West");
    const stored = await ctx.prisma.student.findUnique({ where: { id: ctx.world.brian.id } });
    expect(stored?.streamId).toBe(ctx.world.west.id);
  });

  it("lets the bursar mark a student inactive and keeps their history", async () => {
    const res = await ctx.as.bursar
      .patch(`/students/${newStudentId}`)
      .send({ status: "INACTIVE" })
      .expect(200);

    expect(res.body.status).toBe("INACTIVE");
    const invoices = await ctx.prisma.invoice.count({ where: { studentId: newStudentId } });
    expect(invoices).toBe(1);
  });
});

describe("money stays exact", () => {
  it("adds fee items without floating-point errors", async () => {
    const res = await ctx.as.bursar
      .post("/fee-structures")
      .send({
        form: "FORM_2",
        termId: ctx.world.term.id,
        items: [
          { name: "A", amount: 0.1 },
          { name: "B", amount: 0.2 },
        ],
      })
      .expect(201);

    // 0.1 + 0.2 is 0.30000000000000004 with ordinary numbers
    expect(res.body.total).toBe("0.30");
  });
});