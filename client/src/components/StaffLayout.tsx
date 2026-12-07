import { Link, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { STAFF_ROLES } from '../auth/roles'
import type { Role } from '../types'

interface Tab {
  to: string
  label: string
  roles: Role[]
  exact?: boolean
  /** Other address prefixes that keep this tab highlighted. */
  also?: string[]
}

// Tabs are shown by role. The API enforces the same rules, so hiding a tab is only for tidiness.
// The principal's Overview is the fee collection report, so the principal has no separate Reports tab.
const tabs: Tab[] = [
  { to: '/staff', label: 'Overview', roles: STAFF_ROLES, exact: true },
  { to: '/staff/reports', label: 'Reports', roles: ['BURSAR', 'ADMIN'] },
  { to: '/staff/parents', label: 'Parents', roles: ['BURSAR', 'ADMIN'] },
  { to: '/staff/students', label: 'Students', roles: STAFF_ROLES },
  { to: '/staff/fees', label: 'Fees', roles: STAFF_ROLES },
  { to: '/staff/invoices', label: 'Invoices', roles: STAFF_ROLES },
  { to: '/staff/payments', label: 'Payments', roles: STAFF_ROLES, also: ['/staff/receipts'] },
  { to: '/staff/reminders', label: 'Reminders', roles: STAFF_ROLES },
  { to: '/staff/users', label: 'Users', roles: ['ADMIN'] },
  { to: '/staff/setup', label: 'Setup', roles: ['ADMIN'] },
  { to: '/staff/audit', label: 'Activity', roles: ['ADMIN'] },
]

/** The staff section tabs, shown above every staff page. */
export function StaffLayout() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (!user) {
    return null
  }
  return (
    <div>
      <nav
        aria-label="Staff"
        className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 print:hidden"
      >
        {tabs
          .filter((tab) => tab.roles.includes(user.role))
          .map((tab) => {
            const active = tab.exact
              ? pathname === tab.to
              : [tab.to, ...(tab.also ?? [])].some((prefix) => pathname.startsWith(prefix))
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium ${
                  active
                    ? 'border-blue-800 text-blue-900'
                    : 'border-transparent text-slate-600 hover:text-blue-800'
                }`}
              >
                {tab.label}
              </Link>
            )
          })}
      </nav>
      <Outlet />
    </div>
  )
}