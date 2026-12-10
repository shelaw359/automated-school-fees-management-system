import { ArrowRight, KeyRound } from 'lucide-react'
import { Link, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { homePathFor, roleLabel } from '../auth/roles'
import { Logo } from './Logo'
import { Badge, Button } from './ui'

/** The frame around every signed-in page: header with the user's name, role and a log out button. */
export function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return null
  }

  function handleLogout() {
    navigate('/', { replace: true })
    logout()
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <a href={homePathFor(user.role)} aria-label="EduFees home">
            <Logo />
          </a>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-900">{user.fullName}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <Badge tone="info">{roleLabel(user.role)}</Badge>
            <Link
              to="/account/password"
              aria-label="Change password"
              title="Change password"
              className="inline-flex items-center gap-1.5 rounded-lg p-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <KeyRound size={18} aria-hidden="true" />
              <span className="hidden md:inline">Change password</span>
            </Link>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              Log out <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 print:max-w-none print:p-0">
        <Outlet />
      </main>
    </div>
  )
}