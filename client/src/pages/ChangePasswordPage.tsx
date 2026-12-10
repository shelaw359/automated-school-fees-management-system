import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../auth/auth-context'
import { homePathFor } from '../auth/roles'
import { Field, controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { Alert, Button, Card, LinkButton } from '../components/ui'
import { api, getErrorMessage } from '../lib/api'
import { PASSWORD_RULE } from '../lib/password'

/** Any signed-in user changes their own password here, whatever their role. */
export function ChangePasswordPage() {
  const { user } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  if (!user) {
    return null
  }

  function validate(): string | null {
    if (!current) {
      return 'Enter your current password.'
    }
    if (!PASSWORD_RULE.test(next)) {
      return 'The new password must be 8 to 72 characters with at least one letter and one number.'
    }
    if (next !== confirm) {
      return 'The two new passwords do not match.'
    }
    if (next === current) {
      return 'Choose a new password that is different from your current one.'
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
    setSaving(true)
    setError(null)
    try {
      await api.patch('/auth/password', { currentPassword: current, newPassword: next })
      setCurrent('')
      setNext('')
      setConfirm('')
      setDone(true)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const type = show ? 'text' : 'password'

  return (
    <div>
      <PageHeader
        title="Change password"
        description="Choose a password only you know. Use at least 8 characters, with a letter and a number."
      />

      <div className="mt-6 max-w-xl">
        {done ? (
          <div className="space-y-4">
            <Alert tone="success">
              Your password was changed. Use the new password the next time you sign in. If you are signed in on
              another device, log out there too.
            </Alert>
            <LinkButton to={homePathFor(user.role)}>Back to my account</LinkButton>
          </div>
        ) : (
          <Card>
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {error && <Alert>{error}</Alert>}

              <Field label="Current password" htmlFor="current-password">
                <input
                  id="current-password"
                  type={type}
                  autoComplete="current-password"
                  value={current}
                  onChange={(event) => setCurrent(event.target.value)}
                  className={controlClasses}
                />
              </Field>

              <Field
                label="New password"
                htmlFor="new-password"
                hint="8 to 72 characters, with at least one letter and one number."
              >
                <input
                  id="new-password"
                  type={type}
                  autoComplete="new-password"
                  value={next}
                  onChange={(event) => setNext(event.target.value)}
                  className={controlClasses}
                />
              </Field>

              <Field label="Confirm new password" htmlFor="confirm-password">
                <input
                  id="confirm-password"
                  type={type}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  className={controlClasses}
                />
              </Field>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" loading={saving}>
                  Change password
                </Button>
                <Button variant="ghost" onClick={() => setShow((value) => !value)}>
                  {show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  {show ? 'Hide passwords' : 'Show passwords'}
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </div>
  )
}