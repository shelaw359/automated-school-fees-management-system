import type { Role } from "../generated/prisma/enums.js";

export type JwtPayload = {
  sub: string;
  email: string;
  role: Role;
};

export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};