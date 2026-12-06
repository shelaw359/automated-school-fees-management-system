import { Link, Outlet, useLocation } from 'react-router'

const tabs = [
  {
    to: '/portal',
    label: 'Overview',
    isActive: (path: string) =>
      path === '/portal' || path.startsWith('/portal/children') || path.startsWith('/portal/receipts'),
  },
  {
    to: '/portal/reminders',
    label: 'Reminders',
    isActive: (path: string) => path.startsWith('/portal/reminders'),
  },
]

/** The parent portal's section tabs, shown above every portal page. */
export function PortalLayout() {
  const { pathname } = useLocation()
  return (
    <div>
      <nav aria-label="Portal" className="mb-6 flex gap-1 border-b border-slate-200 print:hidden">
        {tabs.map((tab) => {
          const active = tab.isActive(pathname)
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium ${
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