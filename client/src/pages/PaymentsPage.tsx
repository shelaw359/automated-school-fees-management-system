import { Receipt, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { PaymentActions } from '../components/PaymentActions'
import { Pagination } from '../components/Pagination'
import { PaymentStatusBadge } from '../components/StatusBadges'
import { TableWrap, Td, Th } from '../components/table'
import { Alert, PageSpinner } from '../components/ui'
import { formatDateTime, formatKsh } from '../lib/format'
import { paymentMethodLabel } from '../lib/labels'
import { useApi } from '../lib/useApi'
import { useDebouncedValue } from '../lib/useDebouncedValue'
import type { Page, StaffPayment } from '../types'

const PAGE_SIZE = 20

export function PaymentsPage() {
  const { user } = useAuth()
  const canManage = user?.role === 'BURSAR' || user?.role === 'ADMIN'
  const [status, setStatus] = useState('PENDING')
  const [method, setMethod] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState<string | null>(null)
  const debounced = useDebouncedValue(search.trim())

  const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
  if (status) params.set('status', status)
  if (method) params.set('method', method)
  if (debounced) params.set('search', debounced)

  const { data, error, loading, reload } = useApi<Page<StaffPayment>>(`/payments?${params.toString()}`, {
    keepPrevious: true,
  })

  function handleDone(message: string) {
    setNotice(message)
    reload()
  }

  return (
    <div>
      <PageHeader
        title="Payments"
        description={
          canManage
            ? 'Check each payment, then verify it so it counts toward the balance, or reject it.'
            : 'Every payment recorded by the school.'
        }
      />

      {notice && (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          className={controlClasses}
        >
          <option value="PENDING">Pending verification</option>
          <option value="VERIFIED">Verified</option>
          <option value="REJECTED">Rejected</option>
          <option value="">All payments</option>
        </select>
        <select
          aria-label="Filter by payment method"
          value={method}
          onChange={(event) => {
            setMethod(event.target.value)
            setPage(1)
          }}
          className={controlClasses}
        >
          <option value="">All methods</option>
          <option value="CASH">Cash</option>
          <option value="MPESA">M-Pesa</option>
          <option value="BANK_TRANSFER">Bank transfer</option>
        </select>
        <div className="relative">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            aria-label="Search by reference, student name or admission number"
            placeholder="Reference, name or admission no."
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

      {loading && !data && <PageSpinner />}
      {error && (
        <div className="mt-6">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}

      {data &&
        (data.data.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={status === 'PENDING' ? 'No payments are waiting for verification' : 'No payments found'}>
              {status === 'PENDING'
                ? 'New payments appear here after they are recorded on an invoice.'
                : 'Try changing the filters.'}
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="mt-6">
              <TableWrap>
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Recorded</Th>
                    <Th>Student</Th>
                    <Th className="text-right">Amount</Th>
                    <Th>Method</Th>
                    <Th>Status</Th>
                    <Th>Recorded by</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.data.map((payment) => {
                    const student = payment.invoice.student
                    const studentName = `${student.firstName} ${student.lastName}`
                    return (
                      <tr key={payment.id}>
                        <Td className="whitespace-nowrap">{formatDateTime(payment.createdAt)}</Td>
                        <Td>
                          <Link
                            to={`/staff/invoices/${payment.invoice.id}`}
                            className="font-medium text-blue-800 hover:underline"
                          >
                            {studentName}
                          </Link>
                          <span className="block text-xs text-slate-500">
                            {student.admissionNumber} &middot; {payment.invoice.term.name}
                          </span>
                        </Td>
                        <Td className="text-right font-semibold text-slate-900">{formatKsh(payment.amount)}</Td>
                        <Td>
                          {paymentMethodLabel(payment.method)}
                          {payment.reference && (
                            <span className="block text-xs text-slate-500">{payment.reference}</span>
                          )}
                        </Td>
                        <Td>
                          <PaymentStatusBadge status={payment.status} />
                          {payment.status === 'REJECTED' && payment.notes && (
                            <span className="mt-1 block max-w-xs text-xs text-slate-500">{payment.notes}</span>
                          )}
                        </Td>
                        <Td>{payment.recordedBy.fullName}</Td>
                        <Td>
                          {payment.receipt && (
                            <Link
                              to={`/staff/receipts/${encodeURIComponent(payment.receipt.receiptNumber)}`}
                              className="inline-flex items-center gap-1 font-medium text-blue-800 hover:underline"
                            >
                              <Receipt size={16} aria-hidden="true" /> {payment.receipt.receiptNumber}
                            </Link>
                          )}
                          {canManage && payment.status === 'PENDING' && (
                            <PaymentActions payment={payment} studentName={studentName} onDone={handleDone} />
                          )}
                        </Td>
                      </tr>
                    )
                  })}
                </tbody>
              </TableWrap>
            </div>
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
          </>
        ))}
    </div>
  )
}