import { KeyRound, Pencil, UserCheck, UserX } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { api, getErrorMessage } from '../lib/api'
import { generatePassword, PASSWORD_RULE } from '../lib/password'
import type { Role, UserRow } from '../types'
import { Field, controlClasses } from './forms'
import { Modal } from './Modal'
import { Alert, Button } from './ui'

const STAFF_ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'ADMIN', label: 'Administrator' },
  { value: 'PRINCIPAL', label: 'Principal' },
  { value: 'BURSAR', label: 'Bursar' },
]

interface Props {
  user: UserRow
  isSelf: boolean
  onDone: (message: string) => void
}

function EditUserForm({
  user,
  canChangeRole,
  onClose,
  onDone,
}: {
  user: UserRow
  canChangeRole: boolean
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [fullName, setFullName] = useState(user.fullName)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [role, setRole] = useState<Role>(user.role)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (fullName.trim().length < 2) {
      setError('Enter the full name.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await api.patch(`/users/${user.id}`, {
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        role: canChangeRole && role !== user.role ? role : undefined,
      })
      onClose()
      onDone(`${fullName.trim()} was updated.`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <Field label="Full name" htmlFor="edit-user-name">
        <input
          id="edit-user-name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className={controlClasses}
          maxLength={100}
        />
      </Field>
      <Field label="Phone" htmlFor="edit-user-phone">
        <input
          id="edit-user-phone"
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className={controlClasses}
          maxLength={20}
        />
      </Field>
      {canChangeRole && (
        <Field label="Role" htmlFor="edit-user-role">
          <select
            id="edit-user-role"
            value={role}
            onChange={(event) => setRole(event.target.value as Role)}
            className={controlClasses}
          >
            {STAFF_ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving}>
          Save changes
        </Button>
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function ResetPasswordForm({
  user,
  onClose,
  onDone,
}: {
  user: UserRow
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [password, setPassword] = useState(() => generatePassword())
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [finished, setFinished] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!PASSWORD_RULE.test(password)) {
      setError('The password must be 8 to 72 characters with at least one letter and one number.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await api.patch(`/users/${user.id}/password`, { newPassword: password })
      setFinished(password)
      onDone(`The password for ${user.fullName} was reset.`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(`Email: ${user.email}\nPassword: ${text}`)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  if (finished) {
    return (
      <div className="space-y-4">
        <Alert tone="success">The password was changed. Give it to {user.fullName} now. It is not shown again.</Alert>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Email</dt>
            <dd className="font-medium text-slate-900">{user.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">New password</dt>
            <dd className="font-mono font-medium text-slate-900">{finished}</dd>
          </div>
        </dl>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => copy(finished)}>
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy details'}
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <p className="text-sm text-slate-600">
        Set a new password for {user.fullName}. Their old password stops working at once.
      </p>
      <Field label="New password" htmlFor="reset-password" hint="8 to 72 characters with at least one letter and one number.">
        <div className="flex gap-2">
          <input
            id="reset-password"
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
      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving}>
          Reset password
        </Button>
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function StatusConfirm({
  user,
  onClose,
  onDone,
}: {
  user: UserRow
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const activating = !user.isActive

  async function run() {
    setBusy(true)
    setError(null)
    try {
      await api.patch(`/users/${user.id}/status`, { isActive: activating })
      onClose()
      onDone(`${user.fullName} was ${activating ? 'activated' : 'deactivated'}.`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <p className="text-sm text-slate-700">
        {activating
          ? `${user.fullName} will be able to sign in again.`
          : `${user.fullName} will be signed out and will not be able to sign in. Their records are kept.`}
      </p>
      <div className="flex items-center gap-3">
        <Button variant={activating ? 'primary' : 'danger'} loading={busy} onClick={run}>
          {activating ? 'Activate account' : 'Deactivate account'}
        </Button>
        <Button variant="ghost" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

/** Edit, reset password and activate or deactivate, for one user. */
export function UserActions({ user, isSelf, onDone }: Props) {
  const [mode, setMode] = useState<'edit' | 'reset' | 'status' | null>(null)
  const close = () => setMode(null)
  const canChangeRole = user.role !== 'PARENT' && !isSelf

  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => setMode('edit')}>
          <Pencil size={14} aria-hidden="true" /> Edit
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setMode('reset')}>
          <KeyRound size={14} aria-hidden="true" /> Reset password
        </Button>
        {!isSelf && (
          <Button variant="ghost" size="sm" onClick={() => setMode('status')}>
            {user.isActive ? <UserX size={14} aria-hidden="true" /> : <UserCheck size={14} aria-hidden="true" />}
            {user.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        )}
      </div>

      <Modal open={mode === 'edit'} title={`Edit ${user.fullName}`} onClose={close}>
        <EditUserForm user={user} canChangeRole={canChangeRole} onClose={close} onDone={onDone} />
      </Modal>
      <Modal open={mode === 'reset'} title="Reset password" onClose={close}>
        <ResetPasswordForm user={user} onClose={close} onDone={onDone} />
      </Modal>
      <Modal open={mode === 'status'} title={user.isActive ? 'Deactivate this account?' : 'Activate this account?'} onClose={close}>
        <StatusConfirm user={user} onClose={close} onDone={onDone} />
      </Modal>
    </>
  )
}