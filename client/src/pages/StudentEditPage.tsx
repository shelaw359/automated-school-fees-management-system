import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ErrorNotice } from '../components/data-display'
import { PageHeader } from '../components/PageHeader'
import { StudentForm } from '../components/StudentForm'
import { PageSpinner } from '../components/ui'
import { useApi } from '../lib/useApi'
import type { ParentListItem, StaffStudent, Stream } from '../types'

export function StudentEditPage() {
  const { id } = useParams<{ id: string }>()
  const student = useApi<StaffStudent>(`/students/${id ?? ''}`)
  const parents = useApi<ParentListItem[]>('/parents')
  const streams = useApi<Stream[]>('/streams')

  const error = student.error ?? parents.error ?? streams.error

  return (
    <div>
      <Link
        to="/staff/students"
        className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All students
      </Link>
      <div className="mt-4">
        <PageHeader title="Edit student" />
      </div>

      {error && (
        <div className="mt-6">
          <ErrorNotice
            message={error}
            onRetry={() => {
              student.reload()
              parents.reload()
              streams.reload()
            }}
          />
        </div>
      )}
      {!error && (!student.data || !parents.data || !streams.data) && <PageSpinner />}
      {student.data && parents.data && streams.data && (
        <StudentForm
          key={student.data.id}
          mode="edit"
          studentId={student.data.id}
          streamName={student.data.stream.name}
          streams={streams.data}
          parents={parents.data}
          initial={{
            admissionNumber: student.data.admissionNumber,
            firstName: student.data.firstName,
            lastName: student.data.lastName,
            form: student.data.form,
            streamId: student.data.stream.id,
            guardianId: student.data.guardian.id,
            status: student.data.status,
          }}
        />
      )}
    </div>
  )
}