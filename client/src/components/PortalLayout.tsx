import { Link, Outlet, useLocation } from 'react-router'
import { InstallApp } from './InstallApp'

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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-slate-200 print:hidden">
        <nav aria-label="Portal" className="flex gap-1">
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
        <div className="pb-2">
          <InstallApp />
        </div>
      </div>
      <Outlet />
    </div>
  )
}