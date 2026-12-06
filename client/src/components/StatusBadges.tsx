import { Check, CircleAlert, Clock, Hourglass, X } from 'lucide-react'
import { isOverdue } from '../lib/labels'
import type { InvoiceStatus, PaymentStatus } from '../types'
import { Badge } from './ui'

/** The status of an invoice. An overdue invoice shows a second, red badge. */
export function InvoiceBadges({
  status,
  balance,
  dueDate,
}: {
  status: InvoiceStatus
  balance: string
  dueDate: string
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {status === 'PAID' && (
        <Badge tone="success">
          <Check size={12} aria-hidden="true" /> Paid
        </Badge>
      )}
      {status === 'PARTIAL' && (
        <Badge tone="warning">
          <Clock size={12} aria-hidden="true" /> Partly paid
        </Badge>
      )}
      {status === 'UNPAID' && <Badge tone="neutral">Unpaid</Badge>}
      {isOverdue(dueDate, balance) && (
        <Badge tone="danger">
          <CircleAlert size={12} aria-hidden="true" /> Overdue
        </Badge>
      )}
    </span>
  )
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  if (status === 'VERIFIED') {
    return (
      <Badge tone="success">
        <Check size={12} aria-hidden="true" /> Verified
      </Badge>
    )
  }
  if (status === 'REJECTED') {
    return (
      <Badge tone="danger">
        <X size={12} aria-hidden="true" /> Rejected
      </Badge>
    )
  }
  return (
    <Badge tone="neutral">
      <Hourglass size={12} aria-hidden="true" /> Pending
    </Badge>
  )
}