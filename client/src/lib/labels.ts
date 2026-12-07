import { kenyaToday } from './format'
import type { FormLevel } from '../types'

export function formatForm(form: string): string {
  return form.replace('FORM_', 'Form ')
}

export const FORM_OPTIONS: { value: FormLevel; label: string }[] = [
  { value: 'FORM_1', label: 'Form 1' },
  { value: 'FORM_2', label: 'Form 2' },
  { value: 'FORM_3', label: 'Form 3' },
]

const methods: Record<string, string> = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank transfer',
  MPESA: 'M-Pesa',
}

export function paymentMethodLabel(method: string): string {
  return methods[method] ?? method
}

/** An invoice is overdue from the day after its due date (Kenya time) while money is still owed. */
export function isOverdue(dueDate: string, balance: string): boolean {
  return Number(balance) > 0 && dueDate.slice(0, 10) < kenyaToday()
}