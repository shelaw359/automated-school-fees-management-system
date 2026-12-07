import { Search } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { roleLabel } from '../auth/roles'
import { EmptyState, ErrorNotice } from '../components/data-display'
import { controlClasses } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { TableWrap, Td, Th } from '../components/table'
import { UserActions } from '../components/UserActions'
import { Alert, Badge, LinkButton, PageSpinner } from '../components/ui'
import { useApi } from '../lib/useApi'
import type { Role, UserRow } from '../types'

const ROLE_FILTERS: { value: '' | Role; label: string }[] = [
  { value: '', label: 'All accounts' },
  { value: 'ADMIN', label: 'Administrators' },
  { value: 'PRINCIPAL', label: 'Principals' },
  { value: 'BURSAR', label: 'Bursars' },
  { value: 'PARENT', label: 'Parents' },
]

export function UsersPage() {
  const { user: me } = useAuth()
  const [role, setRole] = useState<'' | Role>('')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const { data, error, loading, reload } = useApi<UserRow[]>(role ? `/users?role=${role}` : '/users', {
    keepPrevious: true,
  })

  const term = search.trim().toLowerCase()
  const rows = (data ?? []).filter(
    (row) => !term || row.fullName.toLowerCase().includes(term) || row.email.toLowerCase().includes(term),
  )

  function handleDone(message: string) {
    setNotice(message)
    reload()
  }

  return (
    <div>
      <PageHeader
        title="Users"
        description="Every account in the system. Parents are registered by the bursar; staff accounts are created here."
        action={<LinkButton to="/staff/users/new">Create a staff account</LinkButton>}
      />

      {notice && (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
        <select
          aria-label="Filter by role"
          value={role}
          onChange={(event) => setRole(event.target.value as '' | Role)}
          className={controlClasses}
        >
          {ROLE_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="relative">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            aria-label="Search by name or email"
            placeholder="Search by name or email"
            value={search}
            maxLength={50}
            onChange={(event) => setSearch(event.target.value)}
            className={`${controlClasses} pl-10`}
          />
        </div>
      </div>

      {loading && !data && <PageSpinner />}
      {error && (
        <div className="mt-6">
          <ErrorNotice message={error} onRetry={reload} />
        </div>
      )}

      {data &&
        (rows.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No accounts match">Try a different search or filter.</EmptyState>
          </div>
        ) : (
          <div className="mt-6">
            <TableWrap>
              <thead className="bg-slate-50">
                <tr>
                  <Th>Name</Th>
                  <Th>Role</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const isSelf = row.id === me?.id
                  return (
                    <tr key={row.id}>
                      <Td>
                        <span className="font-medium text-slate-900">{row.fullName}</span>
                        {isSelf && <span className="ml-2 text-xs text-slate-500">(you)</span>}
                        <span className="block text-xs text-slate-500">
                          {row.email}
                          {row.phone ? ` - ${row.phone}` : ''}
                        </span>
                      </Td>
                      <Td>
                        <Badge tone={row.role === 'PARENT' ? 'neutral' : 'info'}>{roleLabel(row.role)}</Badge>
                      </Td>
                      <Td>
                        {row.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Deactivated</Badge>}
                      </Td>
                      <Td>
                        <UserActions user={row} isSelf={isSelf} onDone={handleDone} />
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </TableWrap>
          </div>
        ))}
    </div>
  )
}