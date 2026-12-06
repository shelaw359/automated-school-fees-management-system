import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  api,
  clearToken,
  getToken,
  setToken,
  setUnauthorizedHandler,
} from '../lib/api'
import type { AuthUser, LoginResponse, Role } from '../types'
import { AuthContext } from './auth-context'
import type { AuthContextValue, AuthStatus } from './auth-context'
import { WrongPortalError } from './errors'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  // If a token is saved, wait until the API confirms it is still valid.
  const [status, setStatus] = useState<AuthStatus>(() => (getToken() ? 'loading' : 'ready'))

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    return () => setUnauthorizedHandler(null)
  }, [])

  useEffect(() => {
    if (!getToken()) {
      return
    }
    let cancelled = false
    api
      .get<AuthUser>('/auth/me')
      .then(({ data }) => {
        if (!cancelled) {
          setUser(data)
        }
      })
      .catch(() => {
        clearToken()
      })
      .finally(() => {
        if (!cancelled) {
          setStatus('ready')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(
    async (email: string, password: string, allowedRoles?: Role[]) => {
      const { data } = await api.post<LoginResponse>('/auth/login', { email, password })
      if (allowedRoles && !allowedRoles.includes(data.user.role)) {
        // Wrong portal: do not keep the token.
        throw new WrongPortalError(data.user.role)
      }
      setToken(data.accessToken)
      setUser(data.user)
      return data.user
    },
    [],
  )

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, logout }),
    [user, status, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}