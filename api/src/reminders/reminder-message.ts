import { formatKsh } from "../common/format.js";
import type { DueGroup } from "./reminders.types.js";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatForm(form: string): string {
  return form.replace("FORM_", "Form ");
}

// Due dates are stored as midnight UTC, so read the date in UTC.
function formatDate(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function buildReminderMessage(group: DueGroup, schoolName: string) {
  const lines = group.invoices.map(
    (invoice) =>
      `- ${invoice.student.name} (${invoice.student.admissionNumber}, ${formatForm(invoice.student.form)} ${invoice.student.stream}), ${invoice.term}: ${formatKsh(invoice.balance)}, due ${formatDate(invoice.dueDate)}`,
  );

  const subject = `School fee reminder from ${schoolName}: ${formatKsh(group.total)} outstanding`;

  const text = [
    `Dear ${group.parent.fullName},`,
    "",
    `This is a reminder from ${schoolName} that the school fees below are overdue:`,
    "",
    ...lines,
    "",
    `Total outstanding: ${formatKsh(group.total)}`,
    "",
    "Please clear the balance with the school office. If you have already paid, thank you, and please ignore this message.",
    "You can also log in to the parent portal to see your children's fee accounts, balances and receipts.",
    "",
    "Thank you.",
    schoolName,
  ].join("\n");

  return { subject, text };
}