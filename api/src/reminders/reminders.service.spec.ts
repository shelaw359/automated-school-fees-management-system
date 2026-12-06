import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RemindersService } from "./reminders.service.js";

// A stand-in for a database decimal.
const dec = (value: string) => ({
  toFixed: (places: number) => Number(value).toFixed(places),
});

type Guardian = { id: string; fullName: string; email: string };
const jane: Guardian = {
  id: "par-1",
  fullName: "Jane Kamau",
  email: "jane@school.test",
};
const grace: Guardian = {
  id: "par-2",
  fullName: "Grace Wanjiru",
  email: "grace@school.test",
};

function invoiceRow(
  id: string,
  firstName: string,
  lastName: string,
  guardian: Guardian,
  total: string,
  paid: string,
) {
  return {
    id,
    totalAmount: dec(total),
    amountPaid: dec(paid),
    dueDate: new Date("2026-09-30T00:00:00Z"),
    term: { name: "Term 3", academicYear: { name: "2026" } },
    student: {
      id: `stu-${id}`,
      admissionNumber: `2026/${id}`,
      firstName,
      lastName,
      form: "FORM_3",
      stream: { name: "West" },
      guardian,
    },
  };
}

const threeInvoices = () => [
  invoiceRow("001", "Brian", "Kamau", jane, "29000", "10000"),
  invoiceRow("002", "Mary", "Kamau", jane, "27500", "0"),
  invoiceRow("005", "Amina", "Wanjiru", grace, "27500", "0"),
];

function setup(env: Record<string, string> = {}) {
  const prisma = {
    invoice: { findMany: vi.fn() },
    reminderLog: { createMany: vi.fn().mockResolvedValue({ count: 0 }) },
  };
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  const email = {
    mode: "console",
    send: vi.fn().mockResolvedValue("CONSOLE"),
  };
  const config = { get: vi.fn((key: string) => env[key]) };
  const service = new RemindersService(
    prisma as never,
    audit as never,
    email as never,
    config as never,
  );
  return { service, prisma, audit, email };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  // 08:00 in Kenya on 6 December 2026
  vi.setSystemTime(new Date("2026-12-06T05:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("RemindersService.preview", () => {
  it("groups one parent's children into a single entry with a combined total", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findMany.mockResolvedValue(threeInvoices());

    const result = await service.preview();

    expect(result.totalParents).toBe(2);
    expect(result.totalInvoices).toBe(3);
    expect(result.totalOutstanding).toBe("74000.00");
    // sorted by parent name: Grace, then Jane
    expect(result.parents.map((group) => group.parent.fullName)).toEqual([
      "Grace Wanjiru",
      "Jane Kamau",
    ]);
    const janeGroup = result.parents[1];
    expect(janeGroup.total).toBe("46500.00");
    expect(janeGroup.invoices.map((invoice) => invoice.balance)).toEqual([
      "19000.00",
      "27500.00",
    ]);
    // sorted by child name: Brian, then Mary
    expect(janeGroup.invoices.map((invoice) => invoice.student.name)).toEqual([
      "Brian Kamau",
      "Mary Kamau",
    ]);
  });

  it("asks only for overdue, unpaid invoices not reminded in the last 7 days", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findMany.mockResolvedValue([]);

    await service.preview();

    expect(prisma.invoice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: { in: ["UNPAID", "PARTIAL"] },
          dueDate: { lt: new Date("2026-12-06T00:00:00.000Z") },
          student: { status: "ACTIVE", guardian: { isActive: true } },
          reminders: {
            none: {
              status: "SENT",
              sentAt: { gte: new Date("2026-11-29T05:00:00.000Z") },
            },
          },
        },
      }),
    );
  });

  it("uses the Kenyan calendar date to decide what is overdue", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findMany.mockResolvedValue([]);
    // 22:30 UTC on 31 December is already 1 January in Kenya
    vi.setSystemTime(new Date("2026-12-31T22:30:00Z"));

    await service.preview();

    const call = prisma.invoice.findMany.mock.calls[0][0];
    expect(call.where.dueDate).toEqual({
      lt: new Date("2027-01-01T00:00:00.000Z"),
    });
  });

  it("leaves out invoices with nothing left to pay", async () => {
    const { service, prisma } = setup();
    prisma.invoice.findMany.mockResolvedValue([
      invoiceRow("001", "Brian", "Kamau", jane, "29000", "29000"),
    ]);

    const result = await service.preview();

    expect(result.totalParents).toBe(0);
    expect(result.parents).toEqual([]);
  });

  it("uses the interval from the settings", async () => {
    const { service, prisma } = setup({ REMINDER_INTERVAL_DAYS: "3" });
    prisma.invoice.findMany.mockResolvedValue([]);

    const result = await service.preview();

    expect(result.intervalDays).toBe(3);
    const call = prisma.invoice.findMany.mock.calls[0][0];
    expect(call.where.reminders.none.sentAt).toEqual({
      gte: new Date("2026-12-03T05:00:00.000Z"),
    });
  });

  it("falls back to 7 days when the interval setting is invalid", async () => {
    const { service, prisma } = setup({ REMINDER_INTERVAL_DAYS: "abc" });
    prisma.invoice.findMany.mockResolvedValue([]);

    const result = await service.preview();

    expect(result.intervalDays).toBe(7);
  });
});

describe("RemindersService.run", () => {
  const actor = {
    id: "staff-1",
    email: "bursar@school.test",
    fullName: "Bursar",
    role: "BURSAR",
  } as const;

  it("sends one email per parent and logs every invoice", async () => {
    const { service, prisma, email, audit } = setup();
    prisma.invoice.findMany.mockResolvedValue(threeInvoices());

    const result = await service.run("MANUAL", actor);

    expect(email.send).toHaveBeenCalledTimes(2);
    expect(email.send.mock.calls.map((call) => call[0].to)).toEqual([
      "grace@school.test",
      "jane@school.test",
    ]);

    expect(prisma.reminderLog.createMany).toHaveBeenCalledTimes(2);
    expect(prisma.reminderLog.createMany.mock.calls[0][0].data).toEqual([
      { invoiceId: "005", channel: "CONSOLE", status: "SENT" },
    ]);
    expect(prisma.reminderLog.createMany.mock.calls[1][0].data).toEqual([
      { invoiceId: "001", channel: "CONSOLE", status: "SENT" },
      { invoiceId: "002", channel: "CONSOLE", status: "SENT" },
    ]);

    expect(result.parentsReminded).toBe(2);
    expect(result.remindersSent).toBe(3);
    expect(result.failed).toBe(0);
    expect(result.mode).toBe("console");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "staff-1",
        action: "REMINDERS_RUN",
        details: {
          trigger: "MANUAL",
          parentsReminded: 2,
          remindersSent: 3,
          failed: 0,
        },
      }),
    );
  });

  it("records failures and carries on with the next parent", async () => {
    const { service, prisma, email } = setup();
    email.mode = "email";
    prisma.invoice.findMany.mockResolvedValue(threeInvoices());
    email.send
      .mockRejectedValueOnce(new Error("Email service error 403: nope"))
      .mockResolvedValueOnce("EMAIL");

    const result = await service.run("MANUAL", actor);

    // Grace comes first and fails; Jane still gets her email
    expect(prisma.reminderLog.createMany.mock.calls[0][0].data).toEqual([
      {
        invoiceId: "005",
        channel: "EMAIL",
        status: "FAILED",
        error: "Email service error 403: nope",
      },
    ]);
    expect(prisma.reminderLog.createMany.mock.calls[1][0].data).toEqual([
      { invoiceId: "001", channel: "EMAIL", status: "SENT" },
      { invoiceId: "002", channel: "EMAIL", status: "SENT" },
    ]);
    expect(result.parentsReminded).toBe(1);
    expect(result.remindersSent).toBe(2);
    expect(result.failed).toBe(1);
    expect(result.parents.map((parent) => parent.result)).toEqual([
      "FAILED",
      "SENT",
    ]);
  });

  it("sends nothing when no one is due", async () => {
    const { service, prisma, email } = setup();
    prisma.invoice.findMany.mockResolvedValue([]);

    const result = await service.run("MANUAL", actor);

    expect(email.send).not.toHaveBeenCalled();
    expect(prisma.reminderLog.createMany).not.toHaveBeenCalled();
    expect(result.parentsReminded).toBe(0);
    expect(result.remindersSent).toBe(0);
  });

  it("refuses to start while another run is in progress", async () => {
    const { service, prisma } = setup();
    let release!: () => void;
    prisma.invoice.findMany.mockReturnValue(
      new Promise((resolve) => {
        release = () => resolve([]);
      }),
    );

    const first = service.run("MANUAL", actor);
    await expect(service.run("SCHEDULED")).rejects.toBeInstanceOf(
      ConflictException,
    );

    release();
    await first;

    // and it can run again once the first has finished
    prisma.invoice.findMany.mockResolvedValue([]);
    await expect(service.run("MANUAL", actor)).resolves.toBeDefined();
  });

  it("logs scheduled runs with no user", async () => {
    const { service, prisma, audit } = setup();
    prisma.invoice.findMany.mockResolvedValue([]);

    await service.run("SCHEDULED");

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: null,
        action: "REMINDERS_RUN",
        details: expect.objectContaining({ trigger: "SCHEDULED" }),
      }),
    );
  });
});

describe("RemindersService.verifyCronSecret", () => {
  it("acts as if the address does not exist when no secret is configured", () => {
    const { service } = setup();
    expect(() => service.verifyCronSecret("anything")).toThrow(
      NotFoundException,
    );
  });

  it("refuses a wrong key", () => {
    const { service } = setup({ CRON_SECRET: "right-key" });
    expect(() => service.verifyCronSecret("wrong-key")).toThrow(
      UnauthorizedException,
    );
  });

  it("refuses a missing key", () => {
    const { service } = setup({ CRON_SECRET: "right-key" });
    expect(() => service.verifyCronSecret(undefined)).toThrow(
      UnauthorizedException,
    );
  });

  it("accepts the right key", () => {
    const { service } = setup({ CRON_SECRET: "right-key" });
    expect(() => service.verifyCronSecret("right-key")).not.toThrow();
  });
});