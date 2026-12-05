import { Role } from "../generated/prisma/enums.js";

/** Roles the admin may create through the users API. Parents are registered by the bursar. */
export const STAFF_ROLES = [Role.ADMIN, Role.PRINCIPAL, Role.BURSAR];

/** 8 to 72 characters (bcrypt ignores anything longer), at least one letter and one digit. */
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
export const PASSWORD_MESSAGE =
  "Password must be 8 to 72 characters and include at least one letter and one number";