import { Navigate, Outlet, useLocation } from 'react-router'
import { PageSpinner } from '../components/ui'
import type { Role } from '../types'
import { useAuth } from './auth-context'
import { homePathFor } from './roles'

/** Lets only signed-in users with one of the allowed roles through. */
export function ProtectedRoute({ allow }: { allow: Role[] }) {
  const { user, status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <PageSpinner />
  }
  if (!user) {
    const loginPath = allow.includes('PARENT') ? '/login/parent' : '/login/staff'
    return <Navigate to={loginPath} replace state={{ from: location }} />
  }
  if (!allow.includes(user.role)) {
    return <Navigate to={homePathFor(user.role)} replace />
  }
  return <Outlet />
}