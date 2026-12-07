import { Check, Copy, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { Field, controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { Alert, Button, Card, LinkButton } from '../components/ui'
import { api, getErrorMessage } from '../lib/api'
import { generatePassword, PASSWORD_RULE } from '../lib/password'
import type { Role } from '../types'

const ROLES: { value: Role; label: string }[] = [
  { value: 'BURSAR', label: 'Bursar' },
  { value: 'PRINCIPAL', label: 'Principal' },
  { value: 'ADMIN', label: 'Administrator' },
]

const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Created {
  fullName: string
  email: string
  password: string
}

export function UserNewPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<Role>('BURSAR')
  const [password, setPassword] = useState(() => generatePassword())
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState<Created | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (fullName.trim().length < 2) {
      setError('Enter the full name.')
      return
    }
    if (!EMAIL_RULE.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }
    if (!PASSWORD_RULE.test(password)) {
      setError('The password must be 8 to 72 characters with at least one letter and one number.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await api.post('/users', {
        email: email.trim(),
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        role,
        password,
      })
      setCreated({ fullName: fullName.trim(), email: email.trim().toLowerCase(), password })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function copy(account: Created) {
    try {
      await navigator.clipboard.writeText(`Email: ${account.email}\nPassword: ${account.password}`)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  if (created) {
    return (
      <div>
        <PageHeader title="Staff account created" />
        <div className="mt-6 max-w-xl space-y-5">
          <Alert tone="success">{created.fullName} can now sign in through the staff login.</Alert>
          <Card>
            <h2 className="font-semibold text-slate-900">Sign-in details</h2>
            <p className="mt-1 text-sm text-slate-600">Give these to them now. The password is not shown again.</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600">Email</dt>
                <dd className="font-medium text-slate-900">{created.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600">Password</dt>
                <dd className="font-mono font-medium text-slate-900">{created.password}</dd>
              </div>
            </dl>
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={() => copy(created)}>
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy details'}
              </Button>
            </div>
          </Card>
          <LinkButton to="/staff/users">Back to users</LinkButton>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Create a staff account" description="Staff sign in through the staff login with these details." />
      <form onSubmit={handleSubmit} noValidate className="mt-6 max-w-xl space-y-5">
        {error && <Alert>{error}</Alert>}

        <Field label="Full name" htmlFor="staff-name">
          <input
            id="staff-name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className={controlClasses}
            maxLength={100}
            autoComplete="off"
          />
        </Field>
        <Field label="Email" htmlFor="staff-email">
          <input
            id="staff-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={controlClasses}
            autoComplete="off"
          />
        </Field>
        <Field label="Phone (optional)" htmlFor="staff-phone">
          <input
            id="staff-phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={controlClasses}
            maxLength={20}
            autoComplete="off"
          />
        </Field>
        <Field
          label="Role"
          htmlFor="staff-role"
          hint="The bursar manages fees and payments, the principal sees reports, and an administrator manages accounts."
        >
          <select
            id="staff-role"
            value={role}
            onChange={(event) => setRole(event.target.value as Role)}
            className={controlClasses}
          >
            {ROLES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Starting password"
          htmlFor="staff-password"
          hint="8 to 72 characters with at least one letter and one number. You will see it once after creating the account."
        >
          <div className="flex gap-2">
            <input
              id="staff-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={`${controlClasses} font-mono`}
              autoComplete="off"
            />
            <Button variant="secondary" aria-label="Generate a new password" onClick={() => setPassword(generatePassword())}>
              <RefreshCw size={16} aria-hidden="true" />
            </Button>
          </div>
        </Field>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="submit" loading={submitting}>
            Create account
          </Button>
          <Link to="/staff/users" className="text-sm font-medium text-slate-600 hover:text-blue-800">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}