/** Reads "1234.5" or "1234.50" as whole cents. Returns null if it is not a valid amount. */
export function parseCents(value: string): number | null {
  const text = value.trim()
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(text)) {
    return null
  }
  const [whole, fraction = ''] = text.split('.')
  return Number(whole) * 100 + Number((fraction + '00').slice(0, 2))
}

export function fromCents(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}