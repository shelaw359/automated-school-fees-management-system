import { useState } from 'react'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { TableWrap, Td, Th } from '../components/table'
import { Badge, PageSpinner } from '../components/ui'
import { roleLabel } from '../auth/roles'
import { formatDateTime } from '../lib/format'
import { useApi } from '../lib/useApi'
import type { AuditLogRow } from '../types'

const ACTION_LABELS: Record<string, string> = {
  USER_CREATED: 'Staff account created',
  USER_UPDATED: 'Account updated',
  USER_ACTIVATED: 'Account activated',
  USER_DEACTIVATED: 'Account deactivated',
  PASSWORD_RESET: 'Password reset',
  PASSWORD_CHANGED: 'Password changed',
  STREAM_CREATED: 'Stream added',
  PARENT_REGISTERED: 'Parent registered',
  PARENT_UPDATED: 'Parent updated',
  STUDENT_REGISTERED: 'Student registered',
  STUDENT_UPDATED: 'Student updated',
  ACADEMIC_YEAR_CREATED: 'Academic year added',
  TERM_CREATED: 'Term added',
  FEE_STRUCTURE_CREATED: 'Fees set',
  FEE_STRUCTURE_UPDATED: 'Fees changed',
  INVOICES_GENERATED: 'Invoices created',
  PAYMENT_RECORDED: 'Payment recorded',
  PAYMENT_VERIFIED: 'Payment verified',
  PAYMENT_REJECTED: 'Payment rejected',
  REMINDERS_RUN: 'Reminders sent',
}

function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.toLowerCase().replaceAll('_', ' ')
}

function describe(details: AuditLogRow['details']): string {
  if (!details) {
    return ''
  }
  return Object.entries(details)
    .filter(([, value]) => value !== null && value !== '')
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(', ')
}

export function AuditPage() {
  const [limit, setLimit] = useState('50')
  const { data, error, loading, reload } = useApi<AuditLogRow[]>(`/audit-logs?limit=${limit}`, {
    keepPrevious: true,
  })

  return (
    <div>
      <PageHeader
        title="Activity log"
        description="A record of important actions: who did what, and when. It cannot be edited."
      />

      <div className="mt-6 max-w-xs">
        <label htmlFor="audit-limit" className="block text-sm font-medium text-slate-800">
          Show the latest
        </label>
        <select
          id="audit-limit"
          value={limit}
          onChange={(event) => setLimit(event.target.value)}
          className={`${controlClasses} mt-1.5`}
        >
          <option value="50">50 actions</option>
          <option value="100">100 actions</option>
          <option value="200">200 actions</option>
        </select>
      </div>

      {loading && !data && <PageSpinner />}
      {error && (
        <div className="mt-6">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}

      {data &&
        (data.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="Nothing has been recorded yet" />
          </div>
        ) : (
          <div className="mt-6">
            <TableWrap>
              <thead className="bg-slate-50">
                <tr>
                  <Th>When</Th>
                  <Th>Who</Th>
                  <Th>Action</Th>
                  <Th>Details</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((entry) => (
                  <tr key={entry.id}>
                    <Td className="whitespace-nowrap">{formatDateTime(entry.createdAt)}</Td>
                    <Td>
                      {entry.user ? (
                        <>
                          <span className="font-medium text-slate-900">{entry.user.fullName}</span>
                          <span className="block text-xs text-slate-500">{roleLabel(entry.user.role)}</span>
                        </>
                      ) : (
                        <Badge tone="neutral">System</Badge>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap font-medium text-slate-900">{actionLabel(entry.action)}</Td>
                    <Td className="max-w-md text-xs text-slate-600">{describe(entry.details)}</Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>
        ))}
    </div>
  )
}