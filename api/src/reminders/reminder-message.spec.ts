import { describe, expect, it } from "vitest";
import { buildReminderMessage, formatForm } from "./reminder-message.js";
import type { DueGroup } from "./reminders.types.js";

const group: DueGroup = {
  parent: { id: "par-1", fullName: "Jane Kamau", email: "jane@school.test" },
  total: "46500.00",
  invoices: [
    {
      id: "inv-1",
      balance: "19000.00",
      dueDate: new Date("2026-09-30T00:00:00Z"),
      term: "Term 3 2026",
      student: {
        id: "stu-1",
        admissionNumber: "2026/001",
        name: "Brian Kamau",
        form: "FORM_3",
        stream: "West",
      },
    },
    {
      id: "inv-2",
      balance: "27500.00",
      dueDate: new Date("2026-09-30T00:00:00Z"),
      term: "Term 3 2026",
      student: {
        id: "stu-2",
        admissionNumber: "2026/002",
        name: "Mary Kamau",
        form: "FORM_1",
        stream: "East",
      },
    },
  ],
};

describe("buildReminderMessage", () => {
  it("puts the school name and combined total in the subject", () => {
    const { subject } = buildReminderMessage(group, "Demo Secondary School");
    expect(subject).toBe(
      "School fee reminder from Demo Secondary School: KSh 46,500.00 outstanding",
    );
  });

  it("lists every child with balance, form, stream and due date", () => {
    const { text } = buildReminderMessage(group, "Demo Secondary School");
    expect(text).toContain("Dear Jane Kamau,");
    expect(text).toContain(
      "Brian Kamau (2026/001, Form 3 West), Term 3 2026: KSh 19,000.00, due 30 Sep 2026",
    );
    expect(text).toContain(
      "Mary Kamau (2026/002, Form 1 East), Term 3 2026: KSh 27,500.00, due 30 Sep 2026",
    );
    expect(text).toContain("Total outstanding: KSh 46,500.00");
  });

  it("turns form codes into readable names", () => {
    expect(formatForm("FORM_1")).toBe("Form 1");
    expect(formatForm("FORM_3")).toBe("Form 3");
  });
});