import { ArrowLeft } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { ErrorNotice } from '../components/data-display'
import { PageHeader } from '../components/PageHeader'
import { StudentForm } from '../components/StudentForm'
import { PageSpinner } from '../components/ui'
import { useApi } from '../lib/useApi'
import type { ParentListItem, Stream } from '../types'

export function StudentNewPage() {
  const [searchParams] = useSearchParams()
  const streams = useApi<Stream[]>('/streams')
  const parents = useApi<ParentListItem[]>('/parents')

  const error = streams.error ?? parents.error

  return (
    <div>
      <Link
        to="/staff/students"
        className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" /> All students
      </Link>
      <div className="mt-4">
        <PageHeader title="Register a student" />
      </div>

      {error && (
        <div className="mt-6">
          <ErrorNotice
            message={error}
            onRetry={() => {
              streams.reload()
              parents.reload()
            }}
          />
        </div>
      )}
      {!error && (!streams.data || !parents.data) && <PageSpinner />}
      {streams.data && parents.data && (
        <StudentForm
          mode="create"
          streams={streams.data}
          parents={parents.data}
          initial={{
            admissionNumber: '',
            firstName: '',
            lastName: '',
            form: 'FORM_1',
            streamId: '',
            guardianId: searchParams.get('guardianId') ?? '',
            status: 'ACTIVE',
          }}
        />
      )}
    </div>
  )
}