import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ErrorNotice, EmptyState } from '../components/data-display'
import { controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { TableWrap, Td, Th } from '../components/table'
import { Alert, Badge, LinkButton, PageSpinner } from '../components/ui'
import { useApi } from '../lib/useApi'
import { useDebouncedValue } from '../lib/useDebouncedValue'
import type { ParentListItem } from '../types'

export function ParentsPage() {
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(search.trim())

  const path = debounced ? `/parents?search=${encodeURIComponent(debounced)}` : '/parents'
  const { data, error, loading, reload } = useApi<ParentListItem[]>(path, { keepPrevious: true })

  return (
    <div>
      <PageHeader
        title="Parents"
        description="Parent accounts and the children linked to them."
        action={<LinkButton to="/staff/parents/new">Register a parent</LinkButton>}
      />

      {notice && (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <div className="relative mt-6 max-w-md">
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          aria-label="Search parents by name, email or phone"
          placeholder="Search by name, email or phone"
          value={search}
          maxLength={50}
          onChange={(event) => setSearch(event.target.value)}
          className={`${controlClasses} pl-10`}
        />
      </div>

      {loading && !data && <PageSpinner />}
      {error && (
        <div className="mt-6">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}

      {data &&
        (data.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={debounced ? 'No parents match your search' : 'No parents registered yet'}>
              {debounced ? 'Try a different name, email or phone number.' : 'Register the first parent to get started.'}
            </EmptyState>
          </div>
        ) : (
          <div className="mt-6">
            <TableWrap>
              <thead className="bg-slate-50">
                <tr>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Phone</Th>
                  <Th className="text-right">Children</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((parent) => (
                  <tr key={parent.id}>
                    <Td>
                      <Link
                        to={`/staff/parents/${parent.id}`}
                        className="font-medium text-blue-800 hover:underline"
                      >
                        {parent.fullName}
                      </Link>
                    </Td>
                    <Td>{parent.email}</Td>
                    <Td>{parent.phone ?? '-'}</Td>
                    <Td className="text-right">{parent._count.children}</Td>
                    <Td>
                      {parent.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Deactivated</Badge>}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>
        ))}
    </div>
  )
}