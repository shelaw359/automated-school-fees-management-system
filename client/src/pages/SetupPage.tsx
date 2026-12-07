import { CalendarPlus, Plus } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { Field, controlClasses } from '../components/forms'
import { Modal } from '../components/Modal'
import { PageHeader } from '../components/PageHeader'
import { TableWrap, Td, Th } from '../components/table'
import { Alert, Badge, Button, Card, PageSpinner } from '../components/ui'
import { api, getErrorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import { useApi } from '../lib/useApi'
import type { AcademicYear, Stream } from '../types'

function YearForm({ onClose, onDone }: { onClose: () => void; onDone: (message: string) => void }) {
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [isCurrent, setIsCurrent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (name.trim().length < 2 || !startDate || !endDate) {
      setError('Enter a name, a start date and an end date.')
      return
    }
    if (endDate <= startDate) {
      setError('The end date must be after the start date.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await api.post('/academic-years', { name: name.trim(), startDate, endDate, isCurrent })
      onClose()
      onDone(`Academic year ${name.trim()} was added.`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <Field label="Name" htmlFor="year-name" hint="For example 2027.">
        <input
          id="year-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={controlClasses}
          maxLength={30}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts" htmlFor="year-start">
          <input
            id="year-start"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className={controlClasses}
          />
        </Field>
        <Field label="Ends" htmlFor="year-end">
          <input
            id="year-end"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className={controlClasses}
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={isCurrent}
          onChange={(event) => setIsCurrent(event.target.checked)}
          className="h-4 w-4 rounded border-slate-300"
        />
        Mark this as the current academic year
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving}>
          Add academic year
        </Button>
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function TermForm({
  year,
  onClose,
  onDone,
}: {
  year: AcademicYear
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (name.trim().length < 2 || !startDate || !endDate || !dueDate) {
      setError('Enter a name and the start, end and fee due dates.')
      return
    }
    if (endDate <= startDate) {
      setError('The end date must be after the start date.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await api.post(`/academic-years/${year.id}/terms`, { name: name.trim(), startDate, endDate, dueDate })
      onClose()
      onDone(`${name.trim()} was added to ${year.name}.`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <p className="text-sm text-slate-600">
        {year.name} runs from {formatDate(year.startDate)} to {formatDate(year.endDate)}. The term must fall inside
        it, and the fee due date inside the term.
      </p>
      <Field label="Name" htmlFor="term-name" hint="For example Term 1.">
        <input
          id="term-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={controlClasses}
          maxLength={30}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Starts" htmlFor="term-start">
          <input
            id="term-start"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className={controlClasses}
          />
        </Field>
        <Field label="Ends" htmlFor="term-end">
          <input
            id="term-end"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className={controlClasses}
          />
        </Field>
      </div>
      <Field label="Fees are due by" htmlFor="term-due" hint="Invoices become overdue the day after this date.">
        <input
          id="term-due"
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          className={controlClasses}
        />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving}>
          Add term
        </Button>
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function StreamForm({ onClose, onDone }: { onClose: () => void; onDone: (message: string) => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (name.trim().length < 2) {
      setError('Enter the stream name.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await api.post('/streams', { name: name.trim() })
      onClose()
      onDone(`Stream ${name.trim()} was added.`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <Field label="Stream name" htmlFor="stream-name" hint="For example Central. A student keeps their stream until they leave.">
        <input
          id="stream-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={controlClasses}
          maxLength={30}
        />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving}>
          Add stream
        </Button>
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

export function SetupPage() {
  const years = useApi<AcademicYear[]>('/academic-years', { keepPrevious: true })
  const streams = useApi<Stream[]>('/streams', { keepPrevious: true })
  const [notice, setNotice] = useState<string | null>(null)
  const [dialog, setDialog] = useState<
    { kind: 'year' } | { kind: 'term'; year: AcademicYear } | { kind: 'stream' } | null
  >(null)

  const close = () => setDialog(null)
  function handleDone(message: string) {
    setNotice(message)
    years.reload()
    streams.reload()
  }

  return (
    <div>
      <PageHeader
        title="School setup"
        description="The academic calendar and the streams. Fees and invoices are created for these terms."
      />

      {notice && (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Academic calendar</h2>
        <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: 'year' })}>
          <CalendarPlus size={16} aria-hidden="true" /> Add academic year
        </Button>
      </div>

      {years.loading && !years.data && <PageSpinner />}
      {years.error && (
        <div className="mt-4">
          <ErrorNotice message={years.error} onRetry={years.reload} />
        </div>
      )}
      {years.data &&
        (years.data.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No academic years yet">Add the first academic year, then its terms.</EmptyState>
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {years.data.map((year) => (
              <Card key={year.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                      {year.name}
                      {year.isCurrent && <Badge tone="success">Current year</Badge>}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {formatDate(year.startDate)} to {formatDate(year.endDate)}
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: 'term', year })}>
                    <Plus size={16} aria-hidden="true" /> Add term
                  </Button>
                </div>
                <div className="mt-4">
                  {year.terms.length === 0 ? (
                    <p className="text-sm text-slate-600">No terms yet.</p>
                  ) : (
                    <TableWrap>
                      <thead className="bg-slate-50">
                        <tr>
                          <Th>Term</Th>
                          <Th>Starts</Th>
                          <Th>Ends</Th>
                          <Th>Fees due by</Th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {year.terms.map((term) => (
                          <tr key={term.id}>
                            <Td className="font-medium text-slate-900">{term.name}</Td>
                            <Td>{formatDate(term.startDate)}</Td>
                            <Td>{formatDate(term.endDate)}</Td>
                            <Td>{formatDate(term.dueDate)}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </TableWrap>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ))}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Streams</h2>
        <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: 'stream' })}>
          <Plus size={16} aria-hidden="true" /> Add stream
        </Button>
      </div>
      {streams.error && (
        <div className="mt-4">
          <ErrorNotice message={streams.error} onRetry={streams.reload} />
        </div>
      )}
      {streams.data && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {streams.data.map((stream) => (
            <li key={stream.id}>
              <Badge tone="info">{stream.name}</Badge>
            </li>
          ))}
        </ul>
      )}

      <Modal open={dialog?.kind === 'year'} title="Add an academic year" onClose={close}>
        <YearForm onClose={close} onDone={handleDone} />
      </Modal>
      <Modal open={dialog?.kind === 'term'} title={dialog?.kind === 'term' ? `Add a term to ${dialog.year.name}` : 'Add a term'} onClose={close}>
        {dialog?.kind === 'term' && <TermForm year={dialog.year} onClose={close} onDone={handleDone} />}
      </Modal>
      <Modal open={dialog?.kind === 'stream'} title="Add a stream" onClose={close}>
        <StreamForm onClose={close} onDone={handleDone} />
      </Modal>
    </div>
  )
}