import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import { InvoiceBadges } from '../components/StatusBadges'
import { TableWrap, Td, Th } from '../components/table'
import { PageSpinner } from '../components/ui'
import { formatKsh } from '../lib/format'
import { FORM_OPTIONS, formatForm } from '../lib/labels'
import { defaultTermId, toTermOptions } from '../lib/terms'
import { useApi } from '../lib/useApi'
import { useDebouncedValue } from '../lib/useDebouncedValue'
import type { AcademicYear, Page, StaffInvoice, Stream } from '../types'

const PAGE_SIZE = 20

function InvoiceResults({ path, onPage }: { path: string; onPage: (page: number) => void }) {
  const { data, error, loading, reload } = useApi<Page<StaffInvoice>>(path, { keepPrevious: true })

  return (
    <>
      {loading && !data && <PageSpinner />}
      {error && (
        <div className="mt-6">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}
      {data &&
        (data.data.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No invoices found">
              Try another term or filter. Invoices are created from the Fees tab.
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="mt-6">
              <TableWrap>
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Student</Th>
                    <Th>Form and stream</Th>
                    <Th>Parent</Th>
                    <Th className="text-right">Fees</Th>
                    <Th className="text-right">Paid</Th>
                    <Th className="text-right">Balance</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.data.map((invoice) => (
                    <tr key={invoice.id}>
                      <Td>
                        <Link
                          to={`/staff/invoices/${invoice.id}`}
                          className="font-medium text-blue-800 hover:underline"
                        >
                          {invoice.student.firstName} {invoice.student.lastName}
                        </Link>
                        <span className="block text-xs text-slate-500">
                          {invoice.student.admissionNumber} &middot; {invoice.term.name}{' '}
                          {invoice.term.academicYear.name}
                        </span>
                      </Td>
                      <Td>
                        {formatForm(invoice.student.form)} {invoice.student.stream.name}
                      </Td>
                      <Td>
                        {invoice.student.guardian.fullName}
                        {invoice.student.guardian.phone && (
                          <span className="block text-xs text-slate-500">{invoice.student.guardian.phone}</span>
                        )}
                      </Td>
                      <Td className="text-right">{formatKsh(invoice.totalAmount)}</Td>
                      <Td className="text-right text-green-700">{formatKsh(invoice.amountPaid)}</Td>
                      <Td className="text-right font-semibold text-blue-900">{formatKsh(invoice.balance)}</Td>
                      <Td>
                        <InvoiceBadges
                          status={invoice.status}
                          balance={invoice.balance}
                          dueDate={invoice.dueDate}
                        />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </div>
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={onPage} />
          </>
        ))}
    </>
  )
}

export function InvoicesPage() {
  const years = useApi<AcademicYear[]>('/academic-years')
  const streams = useApi<Stream[]>('/streams')
  const [term, setTerm] = useState<string | null>(null)
  const [form, setForm] = useState('')
  const [streamId, setStreamId] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debounced = useDebouncedValue(search.trim())

  const options = years.data ? toTermOptions(years.data) : []
  const termId = term ?? defaultTermId(options) ?? ''

  const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
  if (termId) params.set('termId', termId)
  if (form) params.set('form', form)
  if (streamId) params.set('streamId', streamId)
  if (status) params.set('status', status)
  if (debounced) params.set('search', debounced)

  return (
    <div>
      <PageHeader title="Invoices" description="Every student's fee invoice for a term, with what has been paid." />

      {years.loading && !years.data && <PageSpinner />}
      {years.error && (
        <div className="mt-6">
          <ErrorNotice message={years.error} onRetry={years.reload} />
        </div>
      )}

      {years.data && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              aria-label="Filter by term"
              value={termId}
              onChange={(event) => {
                setTerm(event.target.value)
                setPage(1)
              }}
              className={controlClasses}
            >
              <option value="">All terms</option>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by form"
              value={form}
              onChange={(event) => {
                setForm(event.target.value)
                setPage(1)
              }}
              className={controlClasses}
            >
              <option value="">All forms</option>
              {FORM_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by stream"
              value={streamId}
              onChange={(event) => {
                setStreamId(event.target.value)
                setPage(1)
              }}
              className={controlClasses}
            >
              <option value="">All streams</option>
              {(streams.data ?? []).map((stream) => (
                <option key={stream.id} value={stream.id}>
                  {stream.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                setPage(1)
              }}
              className={controlClasses}
            >
              <option value="">All statuses</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIAL">Partly paid</option>
              <option value="PAID">Paid</option>
            </select>
            <div className="relative">
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                aria-label="Search by student name or admission number"
                placeholder="Name or admission no."
                value={search}
                maxLength={50}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                className={`${controlClasses} pl-10`}
              />
            </div>
          </div>

          <InvoiceResults path={`/invoices?${params.toString()}`} onPage={setPage} />
        </>
      )}
    </div>
  )
}