import { ArrowLeft, Receipt } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Avatar, EmptyState, ErrorNotice, Metric, ProgressBar } from '../components/data-display'
import { InvoiceBadges, PaymentStatusBadge } from '../components/StatusBadges'
import { Badge, PageSpinner } from '../components/ui'
import { formatDate, formatKsh } from '../lib/format'
import { formatForm, paymentMethodLabel } from '../lib/labels'
import { useApi } from '../lib/useApi'
import type { ChildAccount, InvoiceRow } from '../types'

function InvoiceCard({ invoice }: { invoice: InvoiceRow }) {
  const termName = `${invoice.term.name} ${invoice.term.academicYear.name}`
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{termName}</h2>
          <p className="text-sm text-slate-600">Due {formatDate(invoice.dueDate)}</p>
        </div>
        <InvoiceBadges status={invoice.status} balance={invoice.balance} dueDate={invoice.dueDate} />
      </div>

      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-slate-600">Fees</dt>
          <dd className="font-semibold text-slate-900">{formatKsh(invoice.totalAmount)}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-600">Paid</dt>
          <dd className="font-semibold text-green-700">{formatKsh(invoice.amountPaid)}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-600">Balance</dt>
          <dd className="font-semibold text-blue-900">{formatKsh(invoice.balance)}</dd>
        </div>
      </dl>
      <div className="mt-3">
        <ProgressBar paid={invoice.amountPaid} total={invoice.totalAmount} label={`Fees paid for ${termName}`} />
      </div>

      <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">Payments</h3>
      {invoice.payments.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">No payments have been recorded yet.</p>
      ) : (
        <ul className="mt-1 divide-y divide-slate-100">
          {invoice.payments.map((payment) => (
            <li
              key={payment.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"
            >
              <div>
                <p className="font-semibold text-slate-900">{formatKsh(payment.amount)}</p>
                <p className="text-sm text-slate-600">
                  {paymentMethodLabel(payment.method)}
                  {payment.reference ? ` - ${payment.reference}` : ''} &middot;{' '}
                  {formatDate(payment.verifiedAt ?? payment.createdAt)}
                </p>
                {payment.status === 'PENDING' && (
                  <p className="text-xs text-slate-500">Waiting for the school to verify this payment.</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <PaymentStatusBadge status={payment.status} />
                {payment.receipt && (
                  <Link
                    to={`/portal/receipts/${encodeURIComponent(payment.receipt.receiptNumber)}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
                  >
                    <Receipt size={16} aria-hidden="true" /> {payment.receipt.receiptNumber}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function AccountView({ account }: { account: ChildAccount }) {
  const { student, invoices, totals } = account
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Avatar first={student.firstName} last={student.lastName} />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {student.firstName} {student.lastName}
          </h1>
          <p className="text-sm text-slate-600">
            {formatForm(student.form)} {student.stream.name} &middot; Admission no.{' '}
            {student.admissionNumber}
          </p>
        </div>
        {student.status === 'INACTIVE' && <Badge tone="neutral">Inactive</Badge>}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Metric label="Total fees" value={formatKsh(totals.totalFees)} />
        <Metric label="Paid so far" value={formatKsh(totals.totalPaid)} tone="success" />
        <Metric label="Balance due" value={formatKsh(totals.balance)} tone="strong" />
      </div>

      {invoices.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No fees have been charged yet">
            Invoices appear here once the school creates them for a term.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {invoices.map((invoice) => (
            <InvoiceCard key={invoice.id} invoice={invoice} />
          ))}
        </div>
      )}
    </>
  )
}

export function ChildAccountPage() {
  const { id } = useParams<{ id: string }>()
  const { data, error, loading, reload } = useApi<ChildAccount>(`/my/children/${id ?? ''}/account`)

  return (
    <div>
      <Link
        to="/portal"
        className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All children
      </Link>
      {loading && <PageSpinner />}
      {error && (
        <div className="mt-4">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}
      {data && <AccountView account={data} />}
    </div>
  )
}