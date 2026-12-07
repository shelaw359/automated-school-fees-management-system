import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { fromCents, parseCents } from '../lib/money'
import { controlClasses } from './forms'
import { Alert, Button } from './ui'

interface Row {
  name: string
  amount: string
}

export interface FeeItemInput {
  name: string
  amount: number
}

/** Edits the fee items of one form and term. The total updates as you type. */
export function FeeEditor({
  initialItems,
  saving,
  error,
  onSave,
  onCancel,
}: {
  initialItems: { name: string; amount: string }[]
  saving: boolean
  error: string | null
  onSave: (items: FeeItemInput[]) => void
  onCancel: () => void
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    initialItems.length > 0
      ? initialItems.map((item) => ({ name: item.name, amount: item.amount }))
      : [{ name: '', amount: '' }],
  )
  const [localError, setLocalError] = useState<string | null>(null)

  const totalCents = rows.reduce((sum, row) => sum + (parseCents(row.amount) ?? 0), 0)

  function update(index: number, change: Partial<Row>) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...change } : row)))
  }

  function handleSave() {
    const items: FeeItemInput[] = []
    const seen = new Set<string>()
    for (const row of rows) {
      const name = row.name.trim()
      const cents = parseCents(row.amount)
      if (!name) {
        setLocalError('Give every fee item a name.')
        return
      }
      if (cents === null || cents <= 0) {
        setLocalError(`Enter a valid amount for "${name}". Use up to two decimals, for example 2500.50.`)
        return
      }
      if (seen.has(name.toLowerCase())) {
        setLocalError(`"${name}" is listed twice. Each item needs a different name.`)
        return
      }
      seen.add(name.toLowerCase())
      items.push({ name, amount: cents / 100 })
    }
    if (items.length === 0) {
      setLocalError('Add at least one fee item.')
      return
    }
    setLocalError(null)
    onSave(items)
  }

  return (
    <div className="space-y-3">
      {(localError ?? error) && <Alert>{localError ?? error}</Alert>}

      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              aria-label={`Fee item ${index + 1} name`}
              placeholder="Fee item, for example Tuition"
              value={row.name}
              maxLength={100}
              onChange={(event) => update(index, { name: event.target.value })}
              className={controlClasses}
            />
            <div className="relative w-40 shrink-0">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-500"
              >
                KSh
              </span>
              <input
                aria-label={`Fee item ${index + 1} amount in shillings`}
                inputMode="decimal"
                placeholder="0.00"
                value={row.amount}
                onChange={(event) => update(index, { amount: event.target.value })}
                className={`${controlClasses} pl-11 text-right`}
              />
            </div>
            <button
              type="button"
              aria-label={`Remove fee item ${index + 1}`}
              disabled={rows.length === 1}
              onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
              className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <Button variant="ghost" size="sm" onClick={() => setRows((current) => [...current, { name: '', amount: '' }])}>
        <Plus size={16} aria-hidden="true" /> Add fee item
      </Button>

      <div className="flex items-center justify-between border-t border-slate-200 pt-3">
        <span className="text-sm font-semibold text-slate-700">Total per student</span>
        <span className="text-lg font-bold text-blue-900">KSh {fromCents(totalCents)}</span>
      </div>

      <div className="flex items-center gap-3">
        <Button loading={saving} onClick={handleSave}>
          Save fees
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </div>
  )
}