import { ArrowLeft, Receipt } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { Avatar, EmptyState, ErrorNotice, Metric, ProgressBar } from '../components/data-display'
import { PageHeader } from '../components/PageHeader'
import { PaymentActions } from '../components/PaymentActions'
import { RecordPaymentForm } from '../components/RecordPaymentForm'
import { InvoiceBadges, PaymentStatusBadge } from '../components/StatusBadges'
import { Alert, Card, PageSpinner } from '../components/ui'
import { formatDate, formatDateTime, formatKsh } from '../lib/format'
import { formatForm, paymentMethodLabel } from '../lib/labels'
import { useApi } from '../lib/useApi'
import type { StaffInvoiceDetail } from '../types'

function InvoiceView({
  invoice,
  canManage,
  onDone,
}: {
  invoice: StaffInvoiceDetail
  canManage: boolean
  onDone: (message: string) => void
}) {
  const { student } = invoice
  const studentName = `${student.firstName} ${student.lastName}`
  const termName = `${invoice.term.name} ${invoice.term.academicYear.name}`
  const canRecord = canManage && Number(invoice.balance) > 0

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar first={student.firstName} last={student.lastName} />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{studentName}</h1>
            <p className="text-sm text-slate-600">
              {student.admissionNumber} &middot; {formatForm(student.form)} {student.stream.name} &middot;{' '}
              {termName}
            </p>
          </div>
        </div>
        <InvoiceBadges status={invoice.status} balance={invoice.balance} dueDate={invoice.dueDate} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Metric label="Fees" value={formatKsh(invoice.totalAmount)} />
        <Metric label="Paid" value={formatKsh(invoice.amountPaid)} tone="success" />
        <Metric label="Balance due" value={formatKsh(invoice.balance)} tone="strong" />
      </div>
      <div className="mt-3">
        <ProgressBar paid={invoice.amountPaid} total={invoice.totalAmount} label={`Fees paid for ${studentName}`} />
      </div>
      <p className="mt-2 text-sm text-slate-600">Due {formatDate(invoice.dueDate)}</p>

      <Card className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Parent</h2>
        <p className="mt-2 text-slate-900">
          {canManage ? (
            <Link to={`/staff/parents/${student.guardian.id}`} className="font-medium text-blue-800 hover:underline">
              {student.guardian.fullName}
            </Link>
          ) : (
            <span className="font-medium">{student.guardian.fullName}</span>
          )}
        </p>
        <p className="text-sm text-slate-600">{student.guardian.phone ?? 'No phone number on record'}</p>
      </Card>

      <h2 className="mt-8 text-lg font-semibold text-slate-900">Payments</h2>
      <div className="mt-4">
        {invoice.payments.length === 0 ? (
          <EmptyState title="No payments recorded yet" />
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
            {invoice.payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4"
              >
                <div>
                  <p className="font-semibold text-slate-900">{formatKsh(payment.amount)}</p>
                  <p className="text-sm text-slate-600">
                    {paymentMethodLabel(payment.method)}
                    {payment.reference ? ` - ${payment.reference}` : ''} &middot;{' '}
                    {formatDateTime(payment.verifiedAt ?? payment.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <PaymentStatusBadge status={payment.status} />
                  {payment.receipt && (
                    <Link
                      to={`/staff/receipts/${encodeURIComponent(payment.receipt.receiptNumber)}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
                    >
                      <Receipt size={16} aria-hidden="true" /> {payment.receipt.receiptNumber}
                    </Link>
                  )}
                  {canManage && payment.status === 'PENDING' && (
                    <PaymentActions payment={payment} studentName={studentName} onDone={onDone} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {canRecord && (
        <Card className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Record a payment</h2>
          <p className="mt-1 text-sm text-slate-600">
            A new payment stays pending until you verify it. Only verified payments reduce the balance.
          </p>
          <div className="mt-4 max-w-xl">
            <RecordPaymentForm invoiceId={invoice.id} balance={invoice.balance} onRecorded={onDone} />
          </div>
        </Card>
      )}
      {canManage && !canRecord && invoice.status === 'PAID' && (
        <div className="mt-8">
          <Alert tone="success">This invoice is fully paid.</Alert>
        </div>
      )}
    </>
  )
}

export function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const canManage = user?.role === 'BURSAR' || user?.role === 'ADMIN'
  const [notice, setNotice] = useState<string | null>(null)
  const { data, error, loading, reload } = useApi<StaffInvoiceDetail>(`/invoices/${id ?? ''}`, {
    keepPrevious: true,
  })

  function handleDone(message: string) {
    setNotice(message)
    reload()
  }

  return (
    <div>
      <Link
        to="/staff/invoices"
        className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All invoices
      </Link>

      {notice && (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {loading && !data && <PageSpinner />}
      {error && (
        <div className="mt-4">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}
      {data && <InvoiceView invoice={data} canManage={canManage} onDone={handleDone} />}
    </div>
  )
}

// Keeps the page header import used when the title is shown by the view itself.
export { PageHeader as InvoicePageHeader }