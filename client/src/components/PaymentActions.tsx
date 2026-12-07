import { Check } from 'lucide-react'
import { useState } from 'react'
import { api, getErrorMessage } from '../lib/api'
import { formatKsh } from '../lib/format'
import { Field, controlClasses } from './forms'
import { Modal } from './Modal'
import { Alert, Button } from './ui'

interface Props {
  payment: { id: string; amount: string; reference: string | null }
  studentName: string
  /** Called after a payment was verified or rejected, with a message to show. */
  onDone: (message: string) => void
}

/** The Verify and Reject buttons for one pending payment, each with a confirmation. */
export function PaymentActions({ payment, studentName, onDone }: Props) {
  const [mode, setMode] = useState<'verify' | 'reject' | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function close() {
    setMode(null)
    setReason('')
    setError(null)
  }

  async function verify() {
    setBusy(true)
    setError(null)
    try {
      const { data } = await api.post<{ receipt: { receiptNumber: string } }>(
        `/payments/${payment.id}/verify`,
      )
      close()
      onDone(`Payment verified. Receipt ${data.receipt.receiptNumber} was issued.`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function reject() {
    if (reason.trim().length < 3) {
      setError('Give a reason of at least 3 characters.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.post(`/payments/${payment.id}/reject`, { reason: reason.trim() })
      close()
      onDone('Payment rejected. The balance was not changed.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const description = `${formatKsh(payment.amount)} from ${studentName}${payment.reference ? `, reference ${payment.reference}` : ''}`

  return (
    <>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={() => setMode('verify')}>
          <Check size={16} aria-hidden="true" /> Verify
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setMode('reject')}>
          Reject
        </Button>
      </div>

      <Modal open={mode === 'verify'} title="Verify this payment?" onClose={close}>
        <div className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <p className="text-sm text-slate-700">{description}</p>
          <p className="text-sm text-slate-600">
            The invoice balance will be updated and a receipt issued. This cannot be undone.
          </p>
          <div className="flex items-center gap-3">
            <Button loading={busy} onClick={verify}>
              Verify payment
            </Button>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={mode === 'reject'} title="Reject this payment?" onClose={close}>
        <div className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <p className="text-sm text-slate-700">{description}</p>
          <Field label="Reason" htmlFor={`reject-reason-${payment.id}`} hint="This is kept on the payment record.">
            <textarea
              id={`reject-reason-${payment.id}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={300}
              className={controlClasses}
            />
          </Field>
          <div className="flex items-center gap-3">
            <Button variant="danger" loading={busy} onClick={reject}>
              Reject payment
            </Button>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}