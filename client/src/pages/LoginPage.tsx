import { ArrowLeft, Bell, ClipboardList, Eye, EyeOff, Receipt, Users } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { WrongPortalError } from '../auth/errors'
import { homePathFor } from '../auth/roles'
import { Logo } from '../components/Logo'
import { ParentIllustration } from '../components/illustrations/ParentIllustration'
import { Alert, Button } from '../components/ui'
import { demoAccounts, demoPassword, showDemoAccounts } from '../config/site'
import { getErrorMessage } from '../lib/api'
import type { Role } from '../types'

type Portal = 'parent' | 'staff'

const portals: Record<
  Portal,
  {
    title: string
    subtitle: string
    allowed: Role[]
    prefix: string
    otherPath: string
    otherText: string
    wrongPortal: string
  }
> = {
  parent: {
    title: 'Parent Portal',
    subtitle: "Sign in to see your children's fee accounts.",
    allowed: ['PARENT'],
    prefix: '/portal',
    otherPath: '/login/staff',
    otherText: 'School staff? Use the staff login',
    wrongPortal: 'That is a staff account. Please use the staff login.',
  },
  staff: {
    title: 'Staff Login',
    subtitle: 'Sign in to manage fees, payments and receipts.',
    allowed: ['ADMIN', 'PRINCIPAL', 'BURSAR'],
    prefix: '/staff',
    otherPath: '/login/parent',
    otherText: 'Are you a parent? Use the parent portal',
    wrongPortal: 'That is a parent account. Please use the parent portal.',
  },
}

const staffPoints = [
  { icon: Receipt, text: 'Record and verify payments, and issue receipts' },
  { icon: ClipboardList, text: 'Set fees and create invoices for a whole term' },
  { icon: Bell, text: 'Send fee reminders to parents' },
  { icon: Users, text: 'Register parents and students' },
]

export function LoginPage({ portal }: { portal: Portal }) {
  const { user, login } = useAuth()
  const location = useLocation()
  const config = portals[portal]

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Already signed in: go straight to the right home page.
  if (user) {
    const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
    const target =
      from && from.startsWith(config.prefix) && config.allowed.includes(user.role)
        ? from
        : homePathFor(user.role)
    return <Navigate to={target} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await login(email.trim(), password, config.allowed)
    } catch (err) {
      setError(err instanceof WrongPortalError ? config.wrongPortal : getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const accounts = demoAccounts.filter((account) => account.portal === portal)

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-blue-800 p-10 text-white lg:flex">
        <Link to="/" aria-label="EduFees home">
          <Logo tone="light" />
        </Link>
        {portal === 'parent' ? (
          <div>
            <ParentIllustration className="mx-auto w-full max-w-sm" />
            <h2 className="mt-6 text-center text-2xl font-bold">Every child, every balance, one login</h2>
            <p className="mt-2 text-center text-blue-100">
              Fees, payments and receipts in KSh, whenever you need them.
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-3xl font-bold">The fee office, in one place</h2>
            <ul className="mt-8 space-y-5">
              {staffPoints.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-4 text-lg text-blue-50">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-900/60">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-sm text-blue-200">All amounts are in Kenyan shillings (KSh).</p>
      </aside>

      <div className="flex min-h-screen flex-col lg:min-h-0">
        <div className="flex items-center justify-between px-4 py-4 sm:px-8">
          <Link to="/" className="lg:hidden" aria-label="EduFees home">
            <Logo />
          </Link>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-blue-800"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{config.title}</h1>
            <p className="mt-2 text-slate-600">{config.subtitle}</p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
              {error && <Alert>{error}</Alert>}
              {submitting && <Alert tone="info">Signing in. If the server has been idle, this can take up to a minute.</Alert>}

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-800">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm focus:border-blue-800 focus:outline-2 focus:outline-blue-800"
                  placeholder="name@example.com"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-800">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-11 pl-3 text-slate-900 shadow-sm focus:border-blue-800 focus:outline-2 focus:outline-blue-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-blue-800"
                  >
                    {showPassword ? (
                      <EyeOff size={20} aria-hidden="true" />
                    ) : (
                      <Eye size={20} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" loading={submitting} className="w-full">
                {submitting ? 'Signing in' : 'Sign in'}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm">
              <Link to={config.otherPath} className="font-medium text-blue-800 hover:underline">
                {config.otherText}
              </Link>
            </p>

            {showDemoAccounts && (
              <details className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <summary className="cursor-pointer font-medium text-slate-800">Demo accounts</summary>
                <p className="mt-2 text-slate-600">
                  Sample data for trying the system. Select an account to fill in the form. The
                  password for every demo account is{' '}
                  <code className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-900">{demoPassword}</code>.
                </p>
                <ul className="mt-3 space-y-2">
                  {accounts.map((account) => (
                    <li key={account.email}>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail(account.email)
                          setPassword(demoPassword)
                          setError(null)
                        }}
                        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-left hover:border-blue-800 hover:bg-blue-50"
                      >
                        <span className="block font-medium text-slate-900">{account.label}</span>
                        <span className="block text-slate-600">{account.email}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}