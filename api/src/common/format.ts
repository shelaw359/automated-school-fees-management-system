/** Formats an amount string such as "19000.00" as "KSh 19,000.00". */
export function formatKsh(amount: string): string {
  const value = Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `KSh ${value}`;
}

/** Today's calendar date in Kenya (East Africa Time, UTC+3), as YYYY-MM-DD. */
export function kenyaDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}