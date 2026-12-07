import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, getErrorMessage } from '../lib/api'
import { formatForm, FORM_OPTIONS } from '../lib/labels'
import type { FormLevel, ParentListItem, Stream, StudentStatus } from '../types'
import { Field, controlClasses } from './forms'
import { Alert, Button } from './ui'

export interface StudentFormValues {
  admissionNumber: string
  firstName: string
  lastName: string
  form: FormLevel
  streamId: string
  guardianId: string
  status: StudentStatus
}

type Props =
  | { mode: 'create'; streams: Stream[]; parents: ParentListItem[]; initial: StudentFormValues }
  | {
      mode: 'edit'
      studentId: string
      streamName: string
      streams: Stream[]
      parents: ParentListItem[]
      initial: StudentFormValues
    }

const ADMISSION_RULE = /^[A-Za-z0-9][A-Za-z0-9/-]{2,19}$/

export function StudentForm(props: Props) {
  const { mode, streams, parents, initial } = props
  const navigate = useNavigate()

  const [admissionNumber, setAdmissionNumber] = useState(initial.admissionNumber)
  const [firstName, setFirstName] = useState(initial.firstName)
  const [lastName, setLastName] = useState(initial.lastName)
  const [form, setForm] = useState<FormLevel>(initial.form)
  const [streamId, setStreamId] = useState(initial.streamId)
  const [guardianId, setGuardianId] = useState(initial.guardianId)
  const [status, setStatus] = useState<StudentStatus>(initial.status)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function validate(): string | null {
    if (mode === 'create' && !ADMISSION_RULE.test(admissionNumber.trim())) {
      return 'Admission number must be 3 to 20 characters: letters, digits, / or -.'
    }
    if (!firstName.trim() || !lastName.trim()) {
      return 'Enter the first name and the last name.'
    }
    if (mode === 'create' && !streamId) {
      return 'Choose a stream.'
    }
    if (!guardianId) {
      return 'Choose the parent or guardian.'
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
      if (props.mode === 'create') {
        await api.post('/students', {
          admissionNumber: admissionNumber.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          form,
          streamId,
          guardianId,
        })
        navigate('/staff/students', {
          state: { notice: `${firstName.trim()} ${lastName.trim()} was registered.` },
        })
      } else {
        await api.patch(`/students/${props.studentId}`, {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          form,
          guardianId,
          status,
        })
        navigate('/staff/students', {
          state: { notice: `${firstName.trim()} ${lastName.trim()} was updated.` },
        })
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 max-w-2xl space-y-5">
      {error && <Alert>{error}</Alert>}

      {mode === 'create' ? (
        <Field label="Admission number" htmlFor="admission" hint="For example 2026/007. It cannot be changed later.">
          <input
            id="admission"
            value={admissionNumber}
            onChange={(event) => setAdmissionNumber(event.target.value)}
            className={controlClasses}
            maxLength={20}
          />
        </Field>
      ) : (
        <Field label="Admission number" htmlFor="admission">
          <input id="admission" value={admissionNumber} className={controlClasses} disabled readOnly />
        </Field>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" htmlFor="first-name">
          <input
            id="first-name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            className={controlClasses}
            maxLength={50}
          />
        </Field>
        <Field label="Last name" htmlFor="last-name">
          <input
            id="last-name"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            className={controlClasses}
            maxLength={50}
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Form" htmlFor="form">
          <select
            id="form"
            value={form}
            onChange={(event) => setForm(event.target.value as FormLevel)}
            className={controlClasses}
          >
            {FORM_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        {props.mode === 'create' ? (
          <Field label="Stream" htmlFor="stream" hint="A student stays in the same stream until they leave.">
            <select
              id="stream"
              value={streamId}
              onChange={(event) => setStreamId(event.target.value)}
              className={controlClasses}
            >
              <option value="">Choose a stream</option>
              {streams.map((stream) => (
                <option key={stream.id} value={stream.id}>
                  {stream.name}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Stream" htmlFor="stream" hint="The stream is permanent and cannot be changed.">
            <input id="stream" value={props.streamName} className={controlClasses} disabled readOnly />
          </Field>
        )}
      </div>

      <Field label="Parent or guardian" htmlFor="guardian">
        <select
          id="guardian"
          value={guardianId}
          onChange={(event) => setGuardianId(event.target.value)}
          className={controlClasses}
        >
          <option value="">Choose a parent</option>
          {parents.map((parent) => (
            <option key={parent.id} value={parent.id}>
              {parent.fullName} ({parent.email})
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">
          Not listed?{' '}
          <Link to="/staff/parents/new" className="font-medium text-blue-800 hover:underline">
            Register the parent first
          </Link>
          .
        </p>
      </Field>

      {mode === 'edit' && (
        <Field
          label="Status"
          htmlFor="status"
          hint="Mark a student inactive when they leave, so no more invoices are created. Their history is kept."
        >
          <select
            id="status"
            value={status}
            onChange={(event) => setStatus(event.target.value as StudentStatus)}
            className={controlClasses}
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </Field>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button type="submit" loading={submitting}>
          {mode === 'create' ? 'Register student' : 'Save changes'}
        </Button>
        <Link to="/staff/students" className="text-sm font-medium text-slate-600 hover:text-blue-800">
          Cancel
        </Link>
      </div>
      {mode === 'create' && (
        <p className="text-xs text-slate-500">
          The student starts in {formatForm(form)}. An invoice is created when the school generates invoices for
          the term.
        </p>
      )}
    </form>
  )
}