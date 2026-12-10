import axios, { isAxiosError } from 'axios'

const TOKEN_KEY = 'edufees.token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  timeout: 60000,
})

// The token lives in session storage, so closing the tab signs the user out.
export function getToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string): void {
  try {
    sessionStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Storage unavailable (for example private mode limits): the session just will not persist.
  }
}

export function clearToken(): void {
  try {
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // Nothing to clear.
  }
}

let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// An expired or revoked token ends the session everywhere in the app.
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      getToken() &&
      error.config?.url !== '/auth/login'
    ) {
      clearToken()
      onUnauthorized?.()
    }
    return Promise.reject(error)
  },
)

export function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) {
      return "Can't reach the server. Check your connection and try again."
    }
    const message: unknown = error.response.data?.message
    if (Array.isArray(message) && message.length > 0) {
      return String(message[0])
    }
    if (typeof message === 'string' && message) {
      return message
    }
  }
  return 'Something went wrong. Please try again.'
}

/** Wakes the API early if it was asleep. The free hosting stops it after a quiet spell. */
export function warmUpApi(): void {
  void api.get('/health', { timeout: 90000 }).catch(() => {
    // Nothing to do: the real requests report any problem themselves.
  })
}