import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ErrorNotice } from '../components/data-display'
import { Logo } from '../components/Logo'
import { Button, PageSpinner } from '../components/ui'
import { site } from '../config/site'
import { formatDateTime, formatKsh } from '../lib/format'
import { formatForm, paymentMethodLabel } from '../lib/labels'
import { useApi } from '../lib/useApi'
import type { ReceiptView } from '../types'

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-slate-900">{value}</dd>
    </div>
  )
}

export function ReceiptPage() {
  const { receiptNumber } = useParams<{ receiptNumber: string }>()
  const { data, error, loading, reload } = useApi<ReceiptView>(
    `/my/receipts/${encodeURIComponent(receiptNumber ?? '')}`,
  )

  return (
    <div>
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link
          to="/portal"
          className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Back to overview
        </Link>
        {data && (
          <Button onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" /> Print receipt
          </Button>
        )}
      </div>

      {loading && <PageSpinner />}
      {error && (
        <div className="mt-4">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}

      {data && (
        <article className="mx-auto mt-6 max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 print:mt-0 print:border-0 print:shadow-none">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <Logo />
              <p className="mt-2 text-sm text-slate-600">{site.schoolName}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Payment receipt
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900">{data.receiptNumber}</p>
              <p className="text-sm text-slate-600">Issued {formatDateTime(data.issuedAt)}</p>
            </div>
          </div>

          <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            <Field label="Student" value={data.student.name} />
            <Field label="Admission number" value={data.student.admissionNumber} />
            <Field label="Form and stream" value={`${formatForm(data.student.form)} ${data.student.stream}`} />
            <Field label="Parent or guardian" value={data.student.guardian} />
            <Field label="Term" value={data.term} />
            <Field label="Payment method" value={paymentMethodLabel(data.payment.method)} />
            {data.payment.reference && <Field label="Reference" value={data.payment.reference} />}
            <Field label="Received by" value={data.payment.receivedBy} />
            {data.payment.verifiedBy && data.payment.verifiedAt && (
              <Field
                label="Verified"
                value={`${data.payment.verifiedBy}, ${formatDateTime(data.payment.verifiedAt)}`}
              />
            )}
          </dl>

          <div className="mt-6 rounded-lg bg-teal-50 p-5 text-center">
            <p className="text-sm text-teal-900">Amount paid</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-teal-800">
              {formatKsh(data.payment.amount)}
            </p>
          </div>

          <dl className="mt-6 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between py-2">
              <dt className="text-slate-600">Total fees for the term</dt>
              <dd className="font-medium text-slate-900">{formatKsh(data.account.totalFees)}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-slate-600">Paid to date, including this payment</dt>
              <dd className="font-medium text-slate-900">{formatKsh(data.account.paidToDate)}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="font-semibold text-slate-900">Balance remaining</dt>
              <dd className="font-bold text-blue-900">{formatKsh(data.account.balanceAfter)}</dd>
            </div>
          </dl>

          <p className="mt-6 text-xs text-slate-500">
            Issued by EduFees for {site.schoolName}. All amounts are in Kenyan shillings (KSh). Please
            keep this receipt for your records.
          </p>
        </article>
      )}
    </div>
  )
}