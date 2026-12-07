import { useState } from 'react'
import type { FormEvent } from 'react'
import { api, getErrorMessage } from '../lib/api'
import { formatKsh } from '../lib/format'
import { paymentMethodLabel } from '../lib/labels'
import { parseCents } from '../lib/money'
import type { PaymentMethod } from '../types'
import { Field, controlClasses } from './forms'
import { Alert, Button } from './ui'

const METHODS: PaymentMethod[] = ['CASH', 'MPESA', 'BANK_TRANSFER']

const REFERENCE_HINTS: Record<PaymentMethod, string> = {
  CASH: 'Optional. For example the receipt book number.',
  MPESA: 'The M-Pesa confirmation code, for example QWE123ABCD.',
  BANK_TRANSFER: 'The bank slip or transaction number.',
}

/** Records a payment against one invoice. It stays pending until it is verified. */
export function RecordPaymentForm({
  invoiceId,
  balance,
  onRecorded,
}: {
  invoiceId: string
  balance: string
  onRecorded: (message: string) => void
}) {
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('CASH')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cents = parseCents(amount)
    const balanceCents = parseCents(balance) ?? 0
    const ref = reference.trim()

    if (cents === null || cents <= 0) {
      setError('Enter a valid amount, with up to two decimals.')
      return
    }
    if (cents > balanceCents) {
      setError(`The amount cannot be more than the balance of ${formatKsh(balance)}.`)
      return
    }
    if (method !== 'CASH' && ref.length < 3) {
      setError('Enter the payment reference (at least 3 characters).')
      return
    }
    if (ref && (ref.length < 3 || ref.length > 40)) {
      setError('The reference must be 3 to 40 characters.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await api.post('/payments', {
        invoiceId,
        amount: cents / 100,
        method,
        reference: ref || undefined,
        notes: notes.trim() || undefined,
      })
      setAmount('')
      setReference('')
      setNotes('')
      onRecorded(
        `Payment of ${formatKsh(cents / 100)} recorded. It will count toward the balance once it is verified.`,
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (KSh)" htmlFor="pay-amount" hint={`Balance due: ${formatKsh(balance)}`}>
          <input
            id="pay-amount"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={controlClasses}
            autoComplete="off"
          />
        </Field>
        <Field label="Payment method" htmlFor="pay-method">
          <select
            id="pay-method"
            value={method}
            onChange={(event) => setMethod(event.target.value as PaymentMethod)}
            className={controlClasses}
          >
            {METHODS.map((option) => (
              <option key={option} value={option}>
                {paymentMethodLabel(option)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Reference" htmlFor="pay-reference" hint={REFERENCE_HINTS[method]}>
        <input
          id="pay-reference"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          className={controlClasses}
          maxLength={40}
          autoComplete="off"
        />
      </Field>

      <Field label="Notes (optional)" htmlFor="pay-notes">
        <textarea
          id="pay-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
          maxLength={500}
          className={controlClasses}
        />
      </Field>

      <Button type="submit" loading={submitting}>
        Record payment
      </Button>
    </form>
  )
}