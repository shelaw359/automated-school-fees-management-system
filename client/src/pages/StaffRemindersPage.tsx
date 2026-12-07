import { Send } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { EmptyState, ErrorNotice, Metric } from '../components/data-display'
import { Modal } from '../components/Modal'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import { TableWrap, Td, Th } from '../components/table'
import { Alert, Badge, Button, PageSpinner } from '../components/ui'
import { api, getErrorMessage } from '../lib/api'
import { formatDateTime, formatKsh } from '../lib/format'
import { formatForm } from '../lib/labels'
import { useApi } from '../lib/useApi'
import type { Page, ReminderRunResult, ReminderPreview, StaffReminder } from '../types'

const PAGE_SIZE = 20

const CONSOLE_NOTE =
  'Email sending is not set up yet, so reminders are recorded and printed in the server log instead of being emailed.'

function runSummary(result: ReminderRunResult): string {
  if (result.parentsReminded === 0 && result.failed === 0) {
    return 'Nobody needed a reminder right now.'
  }
  const sent = `Reminded ${result.parentsReminded} ${result.parentsReminded === 1 ? 'parent' : 'parents'} about ${result.remindersSent} ${result.remindersSent === 1 ? 'invoice' : 'invoices'}.`
  const failed = result.failed > 0 ? ` ${result.failed} could not be sent and will be tried again on the next run.` : ''
  const mode = result.mode === 'console' ? ` ${CONSOLE_NOTE}` : ''
  return `${sent}${failed}${mode}`
}

export function StaffRemindersPage() {
  const { user } = useAuth()
  const canSend = user?.role === 'BURSAR' || user?.role === 'ADMIN'
  const [page, setPage] = useState(1)
  const preview = useApi<ReminderPreview>('/reminders/preview', { keepPrevious: true })
  const history = useApi<Page<StaffReminder>>(`/reminders?page=${page}&pageSize=${PAGE_SIZE}`, {
    keepPrevious: true,
  })

  const [confirming, setConfirming] = useState(false)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<ReminderRunResult | null>(null)
  const [runError, setRunError] = useState<string | null>(null)

  async function run() {
    setRunning(true)
    setRunError(null)
    try {
      const { data } = await api.post<ReminderRunResult>('/reminders/run')
      setResult(data)
      setConfirming(false)
      setPage(1)
      preview.reload()
      history.reload()
    } catch (err) {
      setRunError(getErrorMessage(err))
    } finally {
      setRunning(false)
    }
  }

  const due = preview.data

  return (
    <div>
      <PageHeader
        title="Reminders"
        description="Parents with overdue fees are reminded about each invoice at most once every few days."
        action={
          canSend && due ? (
            <Button
              disabled={due.totalParents === 0}
              onClick={() => {
                setRunError(null)
                setConfirming(true)
              }}
            >
              <Send size={16} aria-hidden="true" /> Send reminders now
            </Button>
          ) : undefined
        }
      />

      {result && (
        <div className="mt-4">
          <Alert tone={result.failed > 0 ? 'info' : 'success'}>{runSummary(result)}</Alert>
        </div>
      )}

      {preview.loading && !due && <PageSpinner />}
      {preview.error && (
        <div className="mt-6">
          <ErrorNotice message={preview.error} onRetry={preview.reload} />
        </div>
      )}

      {due && (
        <>
          {due.mode === 'console' && (
            <div className="mt-4">
              <Alert tone="info">{CONSOLE_NOTE}</Alert>
            </div>
          )}

          <h2 className="mt-8 text-lg font-semibold text-slate-900">Due for a reminder now</h2>
          <p className="mt-1 text-sm text-slate-600">
            Overdue invoices that have not been reminded in the last {due.intervalDays} days.
          </p>

          {due.totalParents === 0 ? (
            <div className="mt-4">
              <EmptyState title="Nobody needs a reminder right now">
                Everyone with overdue fees has already been reminded recently, or has paid.
              </EmptyState>
            </div>
          ) : (
            <>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <Metric label="Parents to remind" value={String(due.totalParents)} />
                <Metric label="Overdue invoices" value={String(due.totalInvoices)} />
                <Metric label="Total outstanding" value={formatKsh(due.totalOutstanding)} tone="strong" />
              </div>
              <div className="mt-4">
                <TableWrap>
                  <thead className="bg-slate-50">
                    <tr>
                      <Th>Parent</Th>
                      <Th>Children</Th>
                      <Th className="text-right">Outstanding</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {due.parents.map((entry) => (
                      <tr key={entry.parent.id}>
                        <Td>
                          <span className="font-medium text-slate-900">{entry.parent.fullName}</span>
                          <span className="block text-xs text-slate-500">{entry.parent.email}</span>
                        </Td>
                        <Td>
                          {entry.invoices.map((invoice) => (
                            <span key={invoice.id} className="block">
                              {invoice.student.name} ({formatForm(invoice.student.form)}, {invoice.term}):{' '}
                              {formatKsh(invoice.balance)}
                            </span>
                          ))}
                        </Td>
                        <Td className="text-right font-semibold text-blue-900">{formatKsh(entry.total)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              </div>
            </>
          )}
        </>
      )}

      <h2 className="mt-10 text-lg font-semibold text-slate-900">Reminder history</h2>
      {history.loading && !history.data && <PageSpinner />}
      {history.error && (
        <div className="mt-4">
          <ErrorNotice message={history.error} onRetry={history.reload} />
        </div>
      )}
      {history.data &&
        (history.data.data.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No reminders have been sent yet" />
          </div>
        ) : (
          <>
            <div className="mt-4">
              <TableWrap>
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Sent</Th>
                    <Th>Parent</Th>
                    <Th>Student</Th>
                    <Th>Term</Th>
                    <Th>How</Th>
                    <Th>Result</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.data.data.map((reminder) => (
                    <tr key={reminder.id}>
                      <Td className="whitespace-nowrap">{formatDateTime(reminder.sentAt)}</Td>
                      <Td>
                        {reminder.invoice.student.guardian.fullName}
                        <span className="block text-xs text-slate-500">
                          {reminder.invoice.student.guardian.email}
                        </span>
                      </Td>
                      <Td>
                        {reminder.invoice.student.firstName} {reminder.invoice.student.lastName}
                        <span className="block text-xs text-slate-500">
                          {reminder.invoice.student.admissionNumber}
                        </span>
                      </Td>
                      <Td>{reminder.invoice.term.name}</Td>
                      <Td>
                        {reminder.channel === 'EMAIL' ? (
                          <Badge tone="info">Email</Badge>
                        ) : (
                          <Badge tone="neutral">Logged only</Badge>
                        )}
                      </Td>
                      <Td>
                        {reminder.status === 'SENT' ? (
                          <Badge tone="success">Sent</Badge>
                        ) : (
                          <Badge tone="danger">Failed</Badge>
                        )}
                        {reminder.status === 'FAILED' && reminder.error && (
                          <span className="mt-1 block max-w-xs text-xs text-slate-500">{reminder.error}</span>
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </div>
            <Pagination
              page={history.data.page}
              pageSize={history.data.pageSize}
              total={history.data.total}
              onChange={setPage}
            />
          </>
        ))}

      <Modal open={confirming} title="Send reminders now?" onClose={() => setConfirming(false)}>
        <div className="space-y-4">
          {runError && <Alert>{runError}</Alert>}
          <p className="text-sm text-slate-700">
            {due
              ? `${due.totalParents} ${due.totalParents === 1 ? 'parent' : 'parents'} will be reminded about ${due.totalInvoices} overdue ${due.totalInvoices === 1 ? 'invoice' : 'invoices'}.`
              : ''}
          </p>
          {due?.mode === 'console' && <p className="text-sm text-slate-600">{CONSOLE_NOTE}</p>}
          <div className="flex items-center gap-3">
            <Button loading={running} onClick={run}>
              Send reminders
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}