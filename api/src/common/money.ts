export type DecimalLike = { toFixed(decimalPlaces: number): string };

/** Formats a database decimal as a string with two decimals, for example "27500.00". */
export const fmt = (value: DecimalLike): string => value.toFixed(2);

// All arithmetic is done in whole cents, so there is never a rounding error.
export function toCents(value: string): number {
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = value.replace("-", "").split(".");
  const cents = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  return negative ? -cents : cents;
}

export function fromCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(cents);
  return `${sign}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, "0")}`;
}

export const addMoney = (values: string[]): string =>
  fromCents(values.reduce((sum, value) => sum + toCents(value), 0));

export const subtractMoney = (a: string, b: string): string =>
  fromCents(toCents(a) - toCents(b));