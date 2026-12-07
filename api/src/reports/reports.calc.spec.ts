import { describe, expect, it } from "vitest";
import {
  collectionRate,
  collectionsByMethod,
  summarize,
} from "./reports.calc.js";
import type { SummaryInvoice } from "./reports.calc.js";

const TODAY = "2026-12-06";
const DUE = new Date("2026-09-30T00:00:00Z");

function row(
  form: string,
  streamId: string,
  streamName: string,
  total: string,
  paid: string,
  status: SummaryInvoice["status"],
  dueDate: Date = DUE,
): SummaryInvoice {
  return { form, streamId, streamName, totalAmount: total, amountPaid: paid, status, dueDate };
}

// The seeded Term 3 data, in a shuffled order.
const rows: SummaryInvoice[] = [
  row("FORM_3", "s-west", "West", "29000.00", "10000.00", "PARTIAL"),
  row("FORM_1", "s-east", "East", "27500.00", "0.00", "UNPAID"),
  row("FORM_3", "s-south", "South", "29000.00", "29000.00", "PAID"),
  row("FORM_2", "s-north", "North", "28000.00", "0.00", "UNPAID"),
  row("FORM_1", "s-west", "West", "27500.00", "0.00", "UNPAID"),
];

describe("collectionRate", () => {
  it("rounds to one decimal place", () => {
    expect(collectionRate(3900000, 14100000)).toBe(27.7);
    expect(collectionRate(1, 3)).toBe(33.3);
  });

  it("is 0 when no fees were charged", () => {
    expect(collectionRate(0, 0)).toBe(0);
    expect(collectionRate(500, 0)).toBe(0);
  });

  it("is 100 when everything is paid", () => {
    expect(collectionRate(2900000, 2900000)).toBe(100);
  });
});

describe("summarize totals", () => {
  const { totals } = summarize(rows, TODAY);

  it("adds up fees, collected and outstanding exactly", () => {
    expect(totals.invoices).toBe(5);
    expect(totals.totalFees).toBe("141000.00");
    expect(totals.collected).toBe("39000.00");
    expect(totals.outstanding).toBe("102000.00");
    expect(totals.collectionRate).toBe(27.7);
  });

  it("counts invoices by status", () => {
    expect(totals.statusCounts).toEqual({ paid: 1, partial: 1, unpaid: 3 });
  });

  it("counts overdue invoices and the amount still owed on them", () => {
    // all four unpaid or partly paid invoices were due on 30 September
    expect(totals.overdue).toEqual({ count: 4, amount: "102000.00" });
  });

  it("returns zeros for an empty term", () => {
    const empty = summarize([], TODAY);
    expect(empty.totals.invoices).toBe(0);
    expect(empty.totals.totalFees).toBe("0.00");
    expect(empty.totals.collectionRate).toBe(0);
    expect(empty.totals.overdue).toEqual({ count: 0, amount: "0.00" });
    expect(empty.byForm).toEqual([]);
    expect(empty.byStream).toEqual([]);
    expect(empty.byClass).toEqual([]);
  });

  it("avoids floating-point errors", () => {
    const small = summarize(
      [
        row("FORM_1", "s-east", "East", "0.30", "0.10", "PARTIAL"),
        row("FORM_1", "s-east", "East", "0.20", "0.20", "PAID"),
      ],
      TODAY,
    );
    expect(small.totals.totalFees).toBe("0.50");
    expect(small.totals.collected).toBe("0.30");
    expect(small.totals.outstanding).toBe("0.20");
  });
});

describe("summarize overdue rule", () => {
  it("is not overdue on the due date itself, only after it", () => {
    const dueToday = row("FORM_1", "s-east", "East", "100.00", "0.00", "UNPAID", new Date("2026-12-06T00:00:00Z"));
    const dueYesterday = row("FORM_1", "s-east", "East", "100.00", "0.00", "UNPAID", new Date("2026-12-05T00:00:00Z"));

    expect(summarize([dueToday], TODAY).totals.overdue.count).toBe(0);
    expect(summarize([dueYesterday], TODAY).totals.overdue).toEqual({ count: 1, amount: "100.00" });
  });

  it("never counts a fully paid invoice, even long past its due date", () => {
    const paid = row("FORM_1", "s-east", "East", "100.00", "100.00", "PAID");
    expect(summarize([paid], TODAY).totals.overdue.count).toBe(0);
  });

  it("only counts the part still owed on a partly paid invoice", () => {
    const partial = row("FORM_1", "s-east", "East", "100.00", "40.00", "PARTIAL");
    expect(summarize([partial], TODAY).totals.overdue).toEqual({ count: 1, amount: "60.00" });
  });
});

describe("summarize grouping", () => {
  const result = summarize(rows, TODAY);

  it("groups by form in Form 1, 2, 3 order", () => {
    expect(result.byForm.map((group) => group.form)).toEqual(["FORM_1", "FORM_2", "FORM_3"]);
    expect(result.byForm[0]).toMatchObject({
      invoices: 2,
      totalFees: "55000.00",
      collected: "0.00",
      outstanding: "55000.00",
      collectionRate: 0,
    });
    expect(result.byForm[2]).toMatchObject({
      invoices: 2,
      totalFees: "58000.00",
      collected: "39000.00",
      outstanding: "19000.00",
      collectionRate: 67.2,
    });
  });

  it("groups by stream across forms, sorted by name", () => {
    expect(result.byStream.map((group) => group.stream)).toEqual(["East", "North", "South", "West"]);
    const west = result.byStream[3];
    expect(west).toMatchObject({
      streamId: "s-west",
      invoices: 2,
      totalFees: "56500.00",
      collected: "10000.00",
      outstanding: "46500.00",
      collectionRate: 17.7,
    });
  });

  it("groups by class, sorted by form and then stream", () => {
    expect(result.byClass.map((group) => `${group.form} ${group.stream}`)).toEqual([
      "FORM_1 East",
      "FORM_1 West",
      "FORM_2 North",
      "FORM_3 South",
      "FORM_3 West",
    ]);
  });

  it("keeps the totals of the groups equal to the overall totals", () => {
    const sumOutstanding = result.byForm.reduce((sum, group) => sum + Number(group.outstanding), 0);
    expect(sumOutstanding).toBe(Number(result.totals.outstanding));
  });
});

describe("collectionsByMethod", () => {
  it("groups verified payments by method, largest first, with shares", () => {
    const result = collectionsByMethod([
      { method: "MPESA", amount: "5000.00" },
      { method: "CASH", amount: "10000.00" },
      { method: "CASH", amount: "29000.00" },
    ]);

    expect(result).toEqual([
      { method: "CASH", count: 2, amount: "39000.00", share: 88.6 },
      { method: "MPESA", count: 1, amount: "5000.00", share: 11.4 },
    ]);
  });

  it("returns an empty list when nothing has been collected", () => {
    expect(collectionsByMethod([])).toEqual([]);
  });
});