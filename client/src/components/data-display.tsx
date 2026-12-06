import type { ReactNode } from 'react'
import { Alert, Button } from './ui'

type MetricTone = 'default' | 'success' | 'strong'

const metricTones: Record<MetricTone, string> = {
  default: 'text-slate-900',
  success: 'text-green-700',
  strong: 'text-blue-900',
}

export function Metric({
  label,
  value,
  tone = 'default',
}: {
  label: string
  value: string
  tone?: MetricTone
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-600">{label}</p>
      <p className={`mt-1 text-2xl font-bold tracking-tight ${metricTones[tone]}`}>{value}</p>
    </div>
  )
}

export function ProgressBar({ paid, total, label }: { paid: string; total: string; label: string }) {
  const percent =
    Number(total) > 0 ? Math.min(100, Math.max(0, (Number(paid) / Number(total)) * 100)) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
    >
      <div className="h-full rounded-full bg-teal-600" style={{ width: `${percent}%` }} />
    </div>
  )
}

export function Avatar({ first, last }: { first: string; last: string }) {
  const letters = `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase()
  return (
    <span
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-700"
    >
      {letters}
    </span>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <p className="font-semibold text-slate-900">{title}</p>
      {children && <p className="mt-1 text-sm text-slate-600">{children}</p>}
    </div>
  )
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="space-y-3">
      <Alert>{message}</Alert>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}