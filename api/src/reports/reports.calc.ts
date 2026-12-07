import { fromCents, toCents } from "../common/money.js";

/** One invoice, reduced to what the report needs. Amounts are strings such as "29000.00". */
export type SummaryInvoice = {
  totalAmount: string;
  amountPaid: string;
  status: "UNPAID" | "PARTIAL" | "PAID";
  dueDate: Date;
  form: string;
  streamId: string;
  streamName: string;
};

export type GroupTotals = {
  invoices: number;
  totalFees: string;
  collected: string;
  outstanding: string;
  /** Percent of the fees collected, to one decimal place. */
  collectionRate: number;
};

const FORM_ORDER = ["FORM_1", "FORM_2", "FORM_3"];

function formRank(form: string): number {
  const index = FORM_ORDER.indexOf(form);
  return index === -1 ? FORM_ORDER.length : index;
}

/** Percent collected, to one decimal. All inputs are whole cents. */
export function collectionRate(collectedCents: number, feesCents: number): number {
  return feesCents > 0 ? Math.round((collectedCents * 1000) / feesCents) / 10 : 0;
}

function totalsOf(rows: SummaryInvoice[]): GroupTotals {
  let fees = 0;
  let collected = 0;
  for (const row of rows) {
    fees += toCents(row.totalAmount);
    collected += toCents(row.amountPaid);
  }
  return {
    invoices: rows.length,
    totalFees: fromCents(fees),
    collected: fromCents(collected),
    outstanding: fromCents(fees - collected),
    collectionRate: collectionRate(collected, fees),
  };
}

function groupRows(
  rows: SummaryInvoice[],
  keyOf: (row: SummaryInvoice) => string,
): SummaryInvoice[][] {
  const groups = new Map<string, SummaryInvoice[]>();
  for (const row of rows) {
    const key = keyOf(row);
    const list = groups.get(key);
    if (list) {
      list.push(row);
    } else {
      groups.set(key, [row]);
    }
  }
  return [...groups.values()];
}

/**
 * Builds the principal's summary. "today" is the date in Kenya as YYYY-MM-DD:
 * an invoice is overdue from the day after its due date while money is still owed.
 */
export function summarize(rows: SummaryInvoice[], today: string) {
  const statusCounts = { paid: 0, partial: 0, unpaid: 0 };
  let overdueCount = 0;
  let overdueCents = 0;

  for (const row of rows) {
    if (row.status === "PAID") {
      statusCounts.paid += 1;
    } else if (row.status === "PARTIAL") {
      statusCounts.partial += 1;
    } else {
      statusCounts.unpaid += 1;
    }

    const balance = toCents(row.totalAmount) - toCents(row.amountPaid);
    if (balance > 0 && row.dueDate.toISOString().slice(0, 10) < today) {
      overdueCount += 1;
      overdueCents += balance;
    }
  }

  const byForm = groupRows(rows, (row) => row.form)
    .map((list) => ({ form: list[0].form, ...totalsOf(list) }))
    .sort((a, b) => formRank(a.form) - formRank(b.form));

  const byStream = groupRows(rows, (row) => row.streamId)
    .map((list) => ({
      streamId: list[0].streamId,
      stream: list[0].streamName,
      ...totalsOf(list),
    }))
    .sort((a, b) => a.stream.localeCompare(b.stream));

  const byClass = groupRows(rows, (row) => `${row.form}|${row.streamId}`)
    .map((list) => ({
      form: list[0].form,
      streamId: list[0].streamId,
      stream: list[0].streamName,
      ...totalsOf(list),
    }))
    .sort(
      (a, b) =>
        formRank(a.form) - formRank(b.form) || a.stream.localeCompare(b.stream),
    );

  return {
    totals: {
      ...totalsOf(rows),
      statusCounts,
      overdue: { count: overdueCount, amount: fromCents(overdueCents) },
    },
    byForm,
    byStream,
    byClass,
  };
}

/** Verified payments grouped by method, largest first, with each method's share of the total. */
export function collectionsByMethod(payments: { method: string; amount: string }[]) {
  const totals = new Map<string, { count: number; cents: number }>();
  let all = 0;
  for (const payment of payments) {
    const cents = toCents(payment.amount);
    all += cents;
    const entry = totals.get(payment.method) ?? { count: 0, cents: 0 };
    entry.count += 1;
    entry.cents += cents;
    totals.set(payment.method, entry);
  }
  return [...totals.entries()]
    .map(([method, entry]) => ({
      method,
      count: entry.count,
      amount: fromCents(entry.cents),
      share: collectionRate(entry.cents, all),
    }))
    .sort((a, b) => toCents(b.amount) - toCents(a.amount));
}