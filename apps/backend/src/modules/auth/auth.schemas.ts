import { z } from 'zod';

import type { SystemRole } from '../../generated/prisma/client.js';
import { AUTH_PASSWORD_MAX_LENGTH } from './auth.constants.js';

const AUTH_USERNAME_MAX_LENGTH = 50;

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  usernameType: 'El usuario debe ser texto.',
  usernameRequired: 'Ingresa tu nombre de usuario',
  usernameTooLong: `El usuario no puede superar los ${AUTH_USERNAME_MAX_LENGTH} caracteres.`,
  passwordType: 'La contraseña debe ser texto.',
  passwordRequired: 'La contraseña es obligatoria',
  passwordTooLong: `La contraseña no puede superar los ${AUTH_PASSWORD_MAX_LENGTH} caracteres.`,
} as const;

export const loginSchema = z.strictObject({
  username: z
    .string(VALIDATION_MESSAGES.usernameType)
    .trim()
    .toLowerCase()
    .min(1, VALIDATION_MESSAGES.usernameRequired)
    .max(AUTH_USERNAME_MAX_LENGTH, VALIDATION_MESSAGES.usernameTooLong),
  /** Not trimmed, and no minimum length: older accounts must still be able to sign in. */
  password: z
    .string(VALIDATION_MESSAGES.passwordType)
    .min(1, VALIDATION_MESSAGES.passwordRequired)
    .max(AUTH_PASSWORD_MAX_LENGTH, VALIDATION_MESSAGES.passwordTooLong),
});

export type LoginInput = z.infer<typeof loginSchema>;

const SYSTEM_ROLES = ['ADMIN', 'DEV'] as const satisfies readonly SystemRole[];

/**
 * Shape of the claims we sign. Validated after the signature check, so a correctly signed
 * token with a different shape is still rejected. Unknown claims are ignored on purpose:
 * tokens issued before a claim was removed (for example `sandbox`) must keep working.
 */
export const accessTokenPayloadSchema = z.object({
  sub: z.string().min(1),
  username: z.string().min(1),
  role: z.string().min(1),
  systemRole: z.enum(SYSTEM_ROLES).nullable(),
  iat: z.number(),
  exp: z.number(),
});
