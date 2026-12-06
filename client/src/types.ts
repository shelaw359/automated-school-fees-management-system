export type Role = 'ADMIN' | 'PRINCIPAL' | 'BURSAR' | 'PARENT'

export interface AuthUser {
  id: string
  email: string
  fullName: string
  role: Role
}

export interface LoginResponse {
  accessToken: string
  user: AuthUser
}