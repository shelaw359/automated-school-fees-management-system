import { Check, Copy, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { Field, controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { Alert, Button, Card, LinkButton } from '../components/ui'
import { api, getErrorMessage } from '../lib/api'
import { generatePassword, PASSWORD_RULE } from '../lib/password'

interface Created {
  id: string
  fullName: string
  email: string
  password: string
}

const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ParentNewPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState(() => generatePassword())
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState<Created | null>(null)
  const [copied, setCopied] = useState(false)

  function validate(): string | null {
    if (fullName.trim().length < 2) {
      return "Enter the parent's full name."
    }
    if (!EMAIL_RULE.test(email.trim())) {
      return 'Enter a valid email address.'
    }
    if (!PASSWORD_RULE.test(password)) {
      return 'The password must be 8 to 72 characters with at least one letter and one number.'
    }
    return null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const { data } = await api.post<{ id: string }>('/parents', {
        email: email.trim(),
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        password,
      })
      setCreated({
        id: data.id,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
      })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function copyCredentials(account: Created) {
    try {
      await navigator.clipboard.writeText(`Email: ${account.email}\nPassword: ${account.password}`)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  function registerAnother() {
    setCreated(null)
    setFullName('')
    setEmail('')
    setPhone('')
    setPassword(generatePassword())
    setCopied(false)
    setError(null)
  }

  if (created) {
    return (
      <div>
        <PageHeader title="Parent registered" />
        <div className="mt-6 max-w-xl space-y-5">
          <Alert tone="success">{created.fullName} can now sign in to the parent portal.</Alert>
          <Card>
            <h2 className="font-semibold text-slate-900">Sign-in details</h2>
            <p className="mt-1 text-sm text-slate-600">
              Give these to the parent now. The password is not shown again.
            </p>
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
              <Button variant="secondary" size="sm" onClick={() => copyCredentials(created)}>
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy details'}
              </Button>
            </div>
          </Card>
          <div className="flex flex-wrap gap-3">
            <LinkButton to={`/staff/students/new?guardianId=${created.id}`}>
              Register a student for this parent
            </LinkButton>
            <LinkButton to={`/staff/parents/${created.id}`} variant="secondary">
              View parent
            </LinkButton>
            <Button variant="ghost" onClick={registerAnother}>
              Register another parent
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Register a parent" description="Create a parent account so they can use the parent portal." />
      <form onSubmit={handleSubmit} noValidate className="mt-6 max-w-xl space-y-5">
        {error && <Alert>{error}</Alert>}

        <Field label="Full name" htmlFor="full-name">
          <input
            id="full-name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className={controlClasses}
            maxLength={100}
            autoComplete="off"
          />
        </Field>

        <Field label="Email" htmlFor="email" hint="The parent signs in with this email.">
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={controlClasses}
            autoComplete="off"
          />
        </Field>

        <Field label="Phone (optional)" htmlFor="phone">
          <input
            id="phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={controlClasses}
            maxLength={20}
            autoComplete="off"
          />
        </Field>

        <Field
          label="Starting password"
          htmlFor="password"
          hint="8 to 72 characters with at least one letter and one number. You will see it once after registering."
        >
          <div className="flex gap-2">
            <input
              id="password"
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
            Register parent
          </Button>
          <Link to="/staff/parents" className="text-sm font-medium text-slate-600 hover:text-blue-800">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}