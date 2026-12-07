import { Printer } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState, ErrorNotice, Metric, ProgressBar } from '../components/data-display'
import { controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { TableWrap, Td, Th } from '../components/table'
import { Button, Card, PageSpinner } from '../components/ui'
import { formatDateTime, formatKsh } from '../lib/format'
import { FORM_OPTIONS, formatForm, paymentMethodLabel } from '../lib/labels'
import { defaultTermId, toTermOptions } from '../lib/terms'
import { useApi } from '../lib/useApi'
import type { AcademicYear, GroupTotals, ReportSummary } from '../types'

function RateCell({ row }: { row: GroupTotals }) {
  return (
    <div className="flex items-center justify-end gap-2">
      <div className="w-20 print:w-16">
        <ProgressBar paid={row.collected} total={row.totalFees} label="Collection rate" />
      </div>
      <span className="w-14 text-right tabular-nums">{row.collectionRate}%</span>
    </div>
  )
}

function GroupTable({
  labelHeader,
  rows,
}: {
  labelHeader: string
  rows: { key: string; label: string; totals: GroupTotals }[]
}) {
  return (
    <TableWrap>
      <thead className="bg-slate-50">
        <tr>
          <Th>{labelHeader}</Th>
          <Th className="text-right">Invoices</Th>
          <Th className="text-right">Fees billed</Th>
          <Th className="text-right">Collected</Th>
          <Th className="text-right">Outstanding</Th>
          <Th className="text-right">Collected so far</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map(({ key, label, totals }) => (
          <tr key={key}>
            <Td className="font-medium text-slate-900">{label}</Td>
            <Td className="text-right tabular-nums">{totals.invoices}</Td>
            <Td className="text-right tabular-nums">{formatKsh(totals.totalFees)}</Td>
            <Td className="text-right tabular-nums text-green-700">{formatKsh(totals.collected)}</Td>
            <Td className="text-right font-semibold tabular-nums text-blue-900">{formatKsh(totals.outstanding)}</Td>
            <Td>
              <RateCell row={totals} />
            </Td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  )
}

function ClassGrid({ data }: { data: ReportSummary }) {
  const forms = FORM_OPTIONS.filter((option) => data.byForm.some((row) => row.form === option.value))
  const max = Math.max(0, ...data.byClass.map((cell) => Number(cell.outstanding)))

  return (
    <TableWrap>
      <thead className="bg-slate-50">
        <tr>
          <Th>Form</Th>
          {data.byStream.map((stream) => (
            <Th key={stream.streamId} className="text-right">
              {stream.stream}
            </Th>
          ))}
          <Th className="text-right">All streams</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {forms.map((form) => (
          <tr key={form.value}>
            <Td className="font-medium text-slate-900">{form.label}</Td>
            {data.byStream.map((stream) => {
              const cell = data.byClass.find(
                (item) => item.form === form.value && item.streamId === stream.streamId,
              )
              const highest = cell !== undefined && max > 0 && Number(cell.outstanding) === max
              return (
                <Td
                  key={stream.streamId}
                  className={`text-right tabular-nums ${highest ? 'font-bold text-blue-900' : ''}`}
                >
                  {cell ? formatKsh(cell.outstanding) : '-'}
                </Td>
              )
            })}
            <Td className="text-right font-semibold tabular-nums text-slate-900">
              {formatKsh(data.byForm.find((row) => row.form === form.value)?.outstanding ?? '0')}
            </Td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  )
}

function ReportBody({ termId }: { termId: string }) {
  const { data, error, loading, reload } = useApi<ReportSummary>(`/reports/summary?termId=${termId}`, {
    keepPrevious: true,
  })

  return (
    <div className="mt-6">
      {loading && !data && <PageSpinner />}
      {error && <ErrorNotice message={error} onRetry={reload} />}

      {data &&
        (data.totals.invoices === 0 ? (
          <EmptyState title="No invoices for this term yet">
            Invoices appear here after the bursar creates them from the Fees tab.
          </EmptyState>
        ) : (
          <div className="space-y-10">
            <section>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Metric label="Fees billed" value={formatKsh(data.totals.totalFees)} />
                <Metric label="Collected" value={formatKsh(data.totals.collected)} tone="success" />
                <Metric label="Outstanding" value={formatKsh(data.totals.outstanding)} tone="strong" />
                <Metric label="Collection rate" value={`${data.totals.collectionRate}%`} />
              </div>
              <div className="mt-3">
                <ProgressBar
                  paid={data.totals.collected}
                  total={data.totals.totalFees}
                  label="Share of fees collected"
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Only verified payments are counted. Report prepared {formatDateTime(data.generatedAt)}.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">Invoices at a glance</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <Metric label="Paid in full" value={String(data.totals.statusCounts.paid)} tone="success" />
                <Metric label="Partly paid" value={String(data.totals.statusCounts.partial)} />
                <Metric label="Unpaid" value={String(data.totals.statusCounts.unpaid)} />
                <Card>
                  <p className="text-sm text-slate-600">Overdue</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-red-700">
                    {data.totals.overdue.count}
                  </p>
                  <p className="text-xs text-slate-600">{formatKsh(data.totals.overdue.amount)} owed</p>
                </Card>
                <Card>
                  <p className="text-sm text-slate-600">Awaiting verification</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                    {data.pendingPayments}
                  </p>
                  <Link to="/staff/payments" className="text-xs font-medium text-blue-800 hover:underline print:hidden">
                    View payments
                  </Link>
                </Card>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">By form</h2>
              <div className="mt-4">
                <GroupTable
                  labelHeader="Form"
                  rows={data.byForm.map((row) => ({ key: row.form, label: formatForm(row.form), totals: row }))}
                />
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">By stream</h2>
              <div className="mt-4">
                <GroupTable
                  labelHeader="Stream"
                  rows={data.byStream.map((row) => ({ key: row.streamId, label: row.stream, totals: row }))}
                />
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">Outstanding fees by class</h2>
              <p className="mt-1 text-sm text-slate-600">
                The amount still owed in each form and stream. The largest amount is shown in bold.
              </p>
              <div className="mt-4">
                <ClassGrid data={data} />
              </div>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">How fees were paid</h2>
              {data.collectionsByMethod.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">No payments have been verified for this term yet.</p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {data.collectionsByMethod.map((entry) => (
                    <li key={entry.method}>
                      <div className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="font-medium text-slate-900">
                          {paymentMethodLabel(entry.method)}{' '}
                          <span className="font-normal text-slate-500">
                            ({entry.count} {entry.count === 1 ? 'payment' : 'payments'})
                          </span>
                        </span>
                        <span className="tabular-nums text-slate-700">
                          {formatKsh(entry.amount)} &middot; {entry.share}%
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <ProgressBar paid={String(entry.share)} total="100" label={`${paymentMethodLabel(entry.method)} share`} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ))}
    </div>
  )
}

export function ReportsPage({ title = 'Reports', description }: { title?: string; description?: string }) {
  const years = useApi<AcademicYear[]>('/academic-years')
  const [chosen, setChosen] = useState<string | null>(null)

  const options = years.data ? toTermOptions(years.data) : []
  const termId = chosen ?? defaultTermId(options)
  const selected = options.find((option) => option.id === termId)

  return (
    <div>
      <PageHeader
        title={title}
        description={description ?? 'How much has been billed and collected, and where the arrears are.'}
        action={
          selected ? (
            <Button variant="secondary" onClick={() => window.print()} className="print:hidden">
              <Printer size={16} aria-hidden="true" /> Print report
            </Button>
          ) : undefined
        }
      />

      {years.loading && !years.data && <PageSpinner />}
      {years.error && (
        <div className="mt-6">
          <ErrorNotice message={years.error} onRetry={years.reload} />
        </div>
      )}
      {years.data && options.length === 0 && (
        <div className="mt-6">
          <EmptyState title="No terms have been set up yet">
            Ask the administrator to add the academic year and its terms.
          </EmptyState>
        </div>
      )}

      {selected && (
        <>
          <div className="mt-6 max-w-xs print:hidden">
            <label htmlFor="report-term" className="block text-sm font-medium text-slate-800">
              Term
            </label>
            <select
              id="report-term"
              value={selected.id}
              onChange={(event) => setChosen(event.target.value)}
              className={`${controlClasses} mt-1.5`}
            >
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <p className="mt-4 hidden text-lg font-semibold text-slate-900 print:block">{selected.label}</p>
          <ReportBody key={selected.id} termId={selected.id} />
        </>
      )}
    </div>
  )
}