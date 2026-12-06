import { Bell } from 'lucide-react'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { PageSpinner } from '../components/ui'
import { formatDateTime } from '../lib/format'
import { useApi } from '../lib/useApi'
import type { ReminderRow } from '../types'

export function RemindersPage() {
  const { data, error, loading, reload } = useApi<ReminderRow[]>('/my/reminders')

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reminders</h1>
      <p className="mt-1 text-slate-600">
        Fee reminders the school has sent you. A reminder is sent at most once a week for each
        overdue invoice.
      </p>

      {loading && <PageSpinner />}
      {error && (
        <div className="mt-6">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}

      {data &&
        (data.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No reminders yet">
              You will see a message here if a fee balance becomes overdue.
            </EmptyState>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
            {data.map((reminder) => (
              <li key={reminder.id} className="flex items-start gap-4 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <Bell size={20} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900">
                    Reminder about {reminder.invoice.student.firstName}{' '}
                    {reminder.invoice.student.lastName}
                  </p>
                  <p className="text-sm text-slate-600">
                    {reminder.invoice.term.name} &middot; {reminder.invoice.student.admissionNumber}
                  </p>
                </div>
                <p className="shrink-0 text-sm text-slate-500">{formatDateTime(reminder.sentAt)}</p>
              </li>
            ))}
          </ul>
        ))}
    </div>
  )
}