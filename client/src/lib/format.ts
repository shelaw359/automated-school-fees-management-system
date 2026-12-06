const money = new Intl.NumberFormat('en-KE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Formats an amount such as "19000.00" as "KSh 19,000.00". All amounts are Kenyan shillings. */
export function formatKsh(amount: string | number): string {
  return `KSh ${money.format(Number(amount))}`
}

const dateFormat = new Intl.DateTimeFormat('en-KE', {
  timeZone: 'Africa/Nairobi',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const dateTimeFormat = new Intl.DateTimeFormat('en-KE', {
  timeZone: 'Africa/Nairobi',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

// The "en-CA" locale writes dates as YYYY-MM-DD, which compares correctly as text.
const isoDayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Nairobi',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Dates are always shown in Kenya time (East Africa Time). */
export function formatDate(value: string | Date): string {
  return dateFormat.format(new Date(value))
}

export function formatDateTime(value: string | Date): string {
  return dateTimeFormat.format(new Date(value))
}

/** Today's date in Kenya as YYYY-MM-DD. */
export function kenyaToday(): string {
  return isoDayFormat.format(new Date())
}