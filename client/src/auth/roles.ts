import type { Role } from '../types'

export const STAFF_ROLES: Role[] = ['ADMIN', 'PRINCIPAL', 'BURSAR']

export function homePathFor(role: Role): string {
  return role === 'PARENT' ? '/portal' : '/staff'
}

const labels: Record<Role, string> = {
  ADMIN: 'Administrator',
  PRINCIPAL: 'Principal',
  BURSAR: 'Bursar',
  PARENT: 'Parent',
}

export function roleLabel(role: Role): string {
  return labels[role]
}