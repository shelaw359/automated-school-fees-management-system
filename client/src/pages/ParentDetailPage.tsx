import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { Field, controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { TableWrap, Td, Th } from '../components/table'
import { Alert, Badge, Button, Card, LinkButton, PageSpinner } from '../components/ui'
import { api, getErrorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import { formatForm } from '../lib/labels'
import { useApi } from '../lib/useApi'
import type { ParentDetail } from '../types'

function EditForm({ parent, onSaved, onCancel }: { parent: ParentDetail; onSaved: () => void; onCancel: () => void }) {
  const [fullName, setFullName] = useState(parent.fullName)
  const [phone, setPhone] = useState(parent.phone ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (fullName.trim().length < 2) {
      setError("Enter the parent's full name.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      await api.patch(`/parents/${parent.id}`, { fullName: fullName.trim(), phone: phone.trim() || undefined })
      onSaved()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-xl space-y-4">
      {error && <Alert>{error}</Alert>}
      <Field label="Full name" htmlFor="edit-name">
        <input
          id="edit-name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className={controlClasses}
          maxLength={100}
        />
      </Field>
      <Field label="Phone" htmlFor="edit-phone">
        <input
          id="edit-phone"
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className={controlClasses}
          maxLength={20}
        />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving}>
          Save changes
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function ParentView({ parent, reload }: { parent: ParentDetail; reload: () => void }) {
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)

  return (
    <>
      <div className="mt-4">
        <PageHeader
          title={parent.fullName}
          description={`Registered ${formatDate(parent.createdAt)}`}
          action={
            <LinkButton to={`/staff/students/new?guardianId=${parent.id}`}>Register a student</LinkButton>
          }
        />
      </div>

      {saved && (
        <div className="mt-4">
          <Alert tone="success">Changes saved.</Alert>
        </div>
      )}

      <Card className="mt-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">Contact details</h2>
          {!editing && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSaved(false)
                setEditing(true)
              }}
            >
              Edit
            </Button>
          )}
        </div>
        {editing ? (
          <div className="mt-4">
            <EditForm
              parent={parent}
              onCancel={() => setEditing(false)}
              onSaved={() => {
                setEditing(false)
                setSaved(true)
                reload()
              }}
            />
          </div>
        ) : (
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-600">Email</dt>
              <dd className="font-medium text-slate-900">{parent.email}</dd>
            </div>
            <div>
              <dt className="text-slate-600">Phone</dt>
              <dd className="font-medium text-slate-900">{parent.phone ?? '-'}</dd>
            </div>
            <div>
              <dt className="text-slate-600">Account</dt>
              <dd>
                {parent.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Deactivated</Badge>}
              </dd>
            </div>
          </dl>
        )}
      </Card>

      <h2 className="mt-8 text-lg font-semibold text-slate-900">Children</h2>
      <div className="mt-4">
        {parent.children.length === 0 ? (
          <EmptyState title="No children linked yet">Register a student and choose this parent as the guardian.</EmptyState>
        ) : (
          <TableWrap>
            <thead className="bg-slate-50">
              <tr>
                <Th>Admission no.</Th>
                <Th>Name</Th>
                <Th>Form and stream</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parent.children.map((child) => (
                <tr key={child.id}>
                  <Td>{child.admissionNumber}</Td>
                  <Td>
                    <Link to={`/staff/students/${child.id}`} className="font-medium text-blue-800 hover:underline">
                      {child.firstName} {child.lastName}
                    </Link>
                  </Td>
                  <Td>
                    {formatForm(child.form)} {child.stream.name}
                  </Td>
                  <Td>
                    {child.status === 'ACTIVE' ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Inactive</Badge>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </>
  )
}

export function ParentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, error, loading, reload } = useApi<ParentDetail>(`/parents/${id ?? ''}`, { keepPrevious: true })

  return (
    <div>
      <Link
        to="/staff/parents"
        className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All parents
      </Link>
      {loading && !data && <PageSpinner />}
      {error && (
        <div className="mt-4">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}
      {data && <ParentView parent={data} reload={reload} />}
    </div>
  )
}