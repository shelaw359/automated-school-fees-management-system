import { useAuth } from '../auth/auth-context'
import { roleLabel } from '../auth/roles'
import { Card } from '../components/ui'

export function StaffHome() {
  const { user } = useAuth()
  if (!user) {
    return null
  }
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome, {user.fullName}</h1>
      <p className="mt-1 text-slate-600">Your {roleLabel(user.role).toLowerCase()} dashboard will appear here.</p>
      <Card className="mt-6">
        <p className="text-sm text-slate-600">
          Signed in as <span className="font-medium text-slate-900">{user.email}</span>
        </p>
      </Card>
    </div>
  )
}