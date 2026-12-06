import type { Role } from '../types'

export class WrongPortalError extends Error {
  role: Role

  constructor(role: Role) {
    super('This account belongs to a different portal')
    this.role = role
  }
}