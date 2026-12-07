import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import { TableWrap, Td, Th } from '../components/table'
import { Alert, Badge, LinkButton, PageSpinner } from '../components/ui'
import { formatForm, FORM_OPTIONS } from '../lib/labels'
import { useApi } from '../lib/useApi'
import { useDebouncedValue } from '../lib/useDebouncedValue'
import type { Page, StaffStudent, Stream } from '../types'

const PAGE_SIZE = 20

export function StudentsPage() {
  const { user } = useAuth()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const canEdit = user?.role === 'BURSAR' || user?.role === 'ADMIN'

  const [search, setSearch] = useState('')
  const [form, setForm] = useState('')
  const [streamId, setStreamId] = useState('')
  const [status, setStatus] = useState('ACTIVE')
  const [page, setPage] = useState(1)
  const debounced = useDebouncedValue(search.trim())

  const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
  if (debounced) params.set('search', debounced)
  if (form) params.set('form', form)
  if (streamId) params.set('streamId', streamId)
  if (status) params.set('status', status)

  const { data, error, loading, reload } = useApi<Page<StaffStudent>>(`/students?${params.toString()}`, {
    keepPrevious: true,
  })
  const streams = useApi<Stream[]>('/streams')

  return (
    <div>
      <PageHeader
        title="Students"
        description="The school roll. Search, or filter by form, stream and status."
        action={canEdit ? <LinkButton to="/staff/students/new">Register a student</LinkButton> : undefined}
      />

      {notice && (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            aria-label="Search students by name or admission number"
            placeholder="Name or admission no."
            value={search}
            maxLength={50}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            className={`${controlClasses} pl-10`}
          />
        </div>
        <select
          aria-label="Filter by form"
          value={form}
          onChange={(event) => {
            setForm(event.target.value)
            setPage(1)
          }}
          className={controlClasses}
        >
          <option value="">All forms</option>
          {FORM_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by stream"
          value={streamId}
          onChange={(event) => {
            setStreamId(event.target.value)
            setPage(1)
          }}
          className={controlClasses}
        >
          <option value="">All streams</option>
          {(streams.data ?? []).map((stream) => (
            <option key={stream.id} value={stream.id}>
              {stream.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          className={controlClasses}
        >
          <option value="ACTIVE">Active students</option>
          <option value="INACTIVE">Inactive students</option>
          <option value="">All students</option>
        </select>
      </div>

      {loading && !data && <PageSpinner />}
      {error && (
        <div className="mt-6">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}

      {data &&
        (data.data.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No students found">Try changing the search or the filters.</EmptyState>
          </div>
        ) : (
          <>
            <div className="mt-6">
              <TableWrap>
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Admission no.</Th>
                    <Th>Name</Th>
                    <Th>Form and stream</Th>
                    <Th>Parent</Th>
                    <Th>Status</Th>
                    {canEdit && <Th />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.data.map((student) => (
                    <tr key={student.id}>
                      <Td>{student.admissionNumber}</Td>
                      <Td className="font-medium text-slate-900">
                        {student.firstName} {student.lastName}
                      </Td>
                      <Td>
                        {formatForm(student.form)} {student.stream.name}
                      </Td>
                      <Td>
                        {student.guardian.fullName}
                        {student.guardian.phone && (
                          <span className="block text-xs text-slate-500">{student.guardian.phone}</span>
                        )}
                      </Td>
                      <Td>
                        {student.status === 'ACTIVE' ? (
                          <Badge tone="success">Active</Badge>
                        ) : (
                          <Badge tone="neutral">Inactive</Badge>
                        )}
                      </Td>
                      {canEdit && (
                        <Td className="text-right">
                          <Link
                            to={`/staff/students/${student.id}`}
                            className="font-medium text-blue-800 hover:underline"
                          >
                            Edit
                          </Link>
                        </Td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </div>
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
          </>
        ))}
    </div>
  )
}