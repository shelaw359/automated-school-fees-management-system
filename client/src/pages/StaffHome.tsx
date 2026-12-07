import { Link } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { PageHeader } from '../components/PageHeader'
import { Card, LinkButton } from '../components/ui'
import { useApi } from '../lib/useApi'
import type { Page, ParentListItem } from '../types'

function CountCard<T>({
  label,
  path,
  pick,
  to,
}: {
  label: string
  path: string
  pick: (data: T) => number
  to: string
}) {
  const { data, error } = useApi<T>(path)
  return (
    <Link
      to={to}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-800"
    >
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-blue-900">
        {data ? pick(data) : error ? '-' : '...'}
      </p>
    </Link>
  )
}

export function StaffHome() {
  const { user } = useAuth()
  if (!user) {
    return null
  }
  const canManage = user.role === 'BURSAR' || user.role === 'ADMIN'
  const firstName = user.fullName.split(' ')[0]

  return (
    <div>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description={
          canManage
            ? 'Register families, set fees, record payments and keep the school accounts up to date.'
            : 'See the school roll, the fees, invoices and payments.'
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <CountCard<Page<unknown>>
          label="Active students"
          path="/students?status=ACTIVE&pageSize=1"
          pick={(data) => data.total}
          to="/staff/students"
        />
        {canManage && (
          <CountCard<ParentListItem[]>
            label="Registered parents"
            path="/parents"
            pick={(data) => data.length}
            to="/staff/parents"
          />
        )}
        <CountCard<Page<unknown>>
          label="Payments awaiting verification"
          path="/payments?status=PENDING&pageSize=1"
          pick={(data) => data.total}
          to="/staff/payments"
        />
      </div>

      {canManage && (
        <Card className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Quick actions</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <LinkButton to="/staff/payments">Verify payments</LinkButton>
            <LinkButton to="/staff/invoices" variant="secondary">
              Record a payment
            </LinkButton>
            <LinkButton to="/staff/parents/new" variant="secondary">
              Register a parent
            </LinkButton>
            <LinkButton to="/staff/students/new" variant="secondary">
              Register a student
            </LinkButton>
            <LinkButton to="/staff/reminders" variant="secondary">
              Send reminders
            </LinkButton>
          </div>
        </Card>
      )}
    </div>
  )
}