import { useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { FeeEditor } from '../components/FeeEditor'
import type { FeeItemInput } from '../components/FeeEditor'
import { controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { Alert, Button, Card, PageSpinner } from '../components/ui'
import { api, getErrorMessage } from '../lib/api'
import { formatKsh, kenyaToday } from '../lib/format'
import { FORM_OPTIONS, formatForm } from '../lib/labels'
import { useApi } from '../lib/useApi'
import type { AcademicYear, FeeStructure, FormLevel, GenerateInvoicesResult } from '../types'

interface TermOption {
  id: string
  label: string
  startDate: string
  endDate: string
}

function toTermOptions(years: AcademicYear[]): TermOption[] {
  return years
    .flatMap((year) =>
      year.terms.map((term) => ({
        id: term.id,
        label: `${term.name} ${year.name}`,
        startDate: term.startDate,
        endDate: term.endDate,
      })),
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
}

/** The term happening now, otherwise the most recent one that has started. */
function defaultTermId(options: TermOption[]): string | undefined {
  const today = kenyaToday()
  const running = options.find(
    (option) => option.startDate.slice(0, 10) <= today && today <= option.endDate.slice(0, 10),
  )
  if (running) {
    return running.id
  }
  const started = options.filter((option) => option.startDate.slice(0, 10) <= today)
  return (started.length > 0 ? started[started.length - 1] : options[0])?.id
}

function FormFeeCard({
  form,
  termId,
  structure,
  canEdit,
  onChanged,
}: {
  form: FormLevel
  termId: string
  structure: FeeStructure | undefined
  canEdit: boolean
  onChanged: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(items: FeeItemInput[]) {
    setSaving(true)
    setError(null)
    try {
      if (structure) {
        await api.put(`/fee-structures/${structure.id}/items`, { items })
      } else {
        await api.post('/fee-structures', { form, termId, items })
      }
      setEditing(false)
      onChanged()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-900">{formatForm(form)}</h3>
        {structure && (
          <p className="text-right">
            <span className="block text-xs text-slate-500">Per student</span>
            <span className="text-lg font-bold text-blue-900">{formatKsh(structure.total)}</span>
          </p>
        )}
      </div>

      {editing ? (
        <div className="mt-4">
          <FeeEditor
            initialItems={structure?.items ?? []}
            saving={saving}
            error={error}
            onSave={save}
            onCancel={() => {
              setEditing(false)
              setError(null)
            }}
          />
        </div>
      ) : structure ? (
        <>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {structure.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-2">
                <span className="text-slate-700">{item.name}</span>
                <span className="font-medium text-slate-900">{formatKsh(item.amount)}</span>
              </li>
            ))}
          </ul>
          {canEdit && (
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                Edit fees
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-4">
          <p className="text-sm text-slate-600">No fees have been set for this form and term yet.</p>
          {canEdit && (
            <div className="mt-4">
              <Button size="sm" onClick={() => setEditing(true)}>
                Set fees
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

function GenerateInvoicesPanel({ termId, termLabel }: { termId: string; termLabel: string }) {
  const [confirming, setConfirming] = useState(false)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<GenerateInvoicesResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run() {
    setRunning(true)
    setError(null)
    setResult(null)
    try {
      const { data } = await api.post<GenerateInvoicesResult>('/invoices/generate', { termId })
      setResult(data)
      setConfirming(false)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setRunning(false)
    }
  }

  return (
    <Card className="mt-8">
      <h2 className="text-lg font-semibold text-slate-900">Create invoices for {termLabel}</h2>
      <p className="mt-1 max-w-2xl text-sm text-slate-600">
        This creates an invoice for every active student in a form that has fees set. Students who already have
        an invoice for this term are left alone. Once invoices exist for a form, its fees can no longer be changed.
      </p>

      <div className="mt-4 space-y-3">
        {error && <Alert>{error}</Alert>}
        {result && (
          <Alert tone="success">
            <p>
              Created {result.created} {result.created === 1 ? 'invoice' : 'invoices'} for {result.term}.{' '}
              {result.skipped} already existed.
            </p>
            {result.formsWithoutFeeStructure.length > 0 && (
              <p className="mt-1">
                No fees are set yet for {result.formsWithoutFeeStructure.map(formatForm).join(', ')}, so those forms
                were skipped.
              </p>
            )}
          </Alert>
        )}

        {confirming ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button loading={running} onClick={run}>
              Yes, create invoices
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={running}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => {
              setResult(null)
              setConfirming(true)
            }}
          >
            Create invoices
          </Button>
        )}
      </div>
    </Card>
  )
}

function TermFees({ termId, termLabel, canEdit }: { termId: string; termLabel: string; canEdit: boolean }) {
  const { data, error, loading, reload } = useApi<FeeStructure[]>(`/fee-structures?termId=${termId}`, {
    keepPrevious: true,
  })

  return (
    <div className="mt-6">
      {loading && !data && <PageSpinner />}
      {error && <ErrorNotice message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            {FORM_OPTIONS.map((option) => (
              <FormFeeCard
                key={`${termId}-${option.value}`}
                form={option.value}
                termId={termId}
                structure={data.find((structure) => structure.form === option.value)}
                canEdit={canEdit}
                onChanged={reload}
              />
            ))}
          </div>
          {canEdit && <GenerateInvoicesPanel key={termId} termId={termId} termLabel={termLabel} />}
        </>
      )}
    </div>
  )
}

export function FeesPage() {
  const { user } = useAuth()
  const canEdit = user?.role === 'BURSAR' || user?.role === 'ADMIN'
  const years = useApi<AcademicYear[]>('/academic-years')
  const [chosen, setChosen] = useState<string | null>(null)

  const options = years.data ? toTermOptions(years.data) : []
  const selectedId = chosen ?? defaultTermId(options)
  const selected = options.find((option) => option.id === selectedId)

  return (
    <div>
      <PageHeader
        title="Fees"
        description="Fees are set for each form and term. All streams in a form pay the same fees."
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
          <div className="mt-6 max-w-xs">
            <label htmlFor="term" className="block text-sm font-medium text-slate-800">
              Term
            </label>
            <select
              id="term"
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
          <TermFees termId={selected.id} termLabel={selected.label} canEdit={canEdit} />
        </>
      )}
    </div>
  )
}