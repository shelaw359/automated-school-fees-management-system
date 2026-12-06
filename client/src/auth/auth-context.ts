import { createContext, useContext } from 'react'
import type { AuthUser, Role } from '../types'

export type AuthStatus = 'loading' | 'ready'

export interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  /** Signs in. If allowedRoles is given, any other role is refused and no session is started. */
  login: (email: string, password: string, allowedRoles?: Role[]) => Promise<AuthUser>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}