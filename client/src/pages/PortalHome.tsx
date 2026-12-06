import { Link } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { Avatar, EmptyState, ErrorNotice, Metric, ProgressBar } from '../components/data-display'
import { Badge, LinkButton, PageSpinner } from '../components/ui'
import { formatKsh } from '../lib/format'
import { formatForm } from '../lib/labels'
import { useApi } from '../lib/useApi'
import type { ChildSummary, PortalSummary } from '../types'

function ChildCard({ child }: { child: ChildSummary }) {
  const paidInFull = Number(child.totalFees) > 0 && Number(child.balance) === 0
  const noFees = Number(child.totalFees) === 0
  const name = `${child.firstName} ${child.lastName}`

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <Avatar first={child.firstName} last={child.lastName} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold text-slate-900">{name}</h3>
          <p className="text-sm text-slate-600">
            {formatForm(child.form)} {child.stream.name} &middot; {child.admissionNumber}
          </p>
        </div>
        {paidInFull && <Badge tone="success">Paid in full</Badge>}
      </div>

      {noFees ? (
        <p className="mt-5 text-sm text-slate-600">No fees have been charged yet.</p>
      ) : (
        <div className="mt-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm text-slate-600">Balance due</p>
              <p className="text-2xl font-bold tracking-tight text-blue-900">
                {formatKsh(child.balance)}
              </p>
            </div>
            <p className="text-right text-sm text-slate-600">
              {formatKsh(child.totalPaid)} paid of {formatKsh(child.totalFees)}
            </p>
          </div>
          <div className="mt-3">
            <ProgressBar paid={child.totalPaid} total={child.totalFees} label={`Fees paid for ${name}`} />
          </div>
        </div>
      )}

      <div className="mt-5">
        <LinkButton to={`/portal/children/${child.id}`} variant="secondary" size="sm">
          View account
        </LinkButton>
      </div>
    </div>
  )
}

export function PortalHome() {
  const { user } = useAuth()
  const { data, error, loading, reload } = useApi<PortalSummary>('/my/summary')

  if (!user) {
    return null
  }
  const firstName = user.fullName.split(' ')[0]

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome, {firstName}</h1>
      <p className="mt-1 text-slate-600">Here is where your children's fees stand today.</p>

      {loading && <PageSpinner />}
      {error && (
        <div className="mt-6">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}

      {data && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Metric label="Total fees" value={formatKsh(data.totals.totalFees)} />
            <Metric label="Paid so far" value={formatKsh(data.totals.totalPaid)} tone="success" />
            <Metric label="Balance due" value={formatKsh(data.totals.balance)} tone="strong" />
          </div>

          <h2 className="mt-10 text-lg font-semibold text-slate-900">Your children</h2>
          {data.children.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="No children are linked to your account yet">
                Please contact the school office to link your children to this account.
              </EmptyState>
            </div>
          ) : (
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              {data.children.map((child) => (
                <ChildCard key={child.id} child={child} />
              ))}
            </div>
          )}

          <p className="mt-8 text-sm text-slate-600">
            Fee reminders sent by the school are listed under{' '}
            <Link to="/portal/reminders" className="font-medium text-blue-800 hover:underline">
              Reminders
            </Link>
            .
          </p>
        </>
      )}
    </div>
  )
}