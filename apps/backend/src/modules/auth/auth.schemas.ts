import { z } from 'zod';

import type { SystemRole } from '../../generated/prisma/client.js';
import { AUTH_EMAIL_MAX_LENGTH, AUTH_PASSWORD_MAX_LENGTH } from './auth.constants.js';

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  emailType: 'El correo debe ser texto.',
  emailInvalid: 'Ingresa un correo electrónico válido',
  emailTooLong: `El correo no puede superar los ${AUTH_EMAIL_MAX_LENGTH} caracteres.`,
  passwordType: 'La contraseña debe ser texto.',
  passwordRequired: 'La contraseña es obligatoria',
  passwordTooLong: `La contraseña no puede superar los ${AUTH_PASSWORD_MAX_LENGTH} caracteres.`,
} as const;

export const loginSchema = z.strictObject({
  email: z
    .string(VALIDATION_MESSAGES.emailType)
    .trim()
    .toLowerCase()
    .pipe(
      z
        .email(VALIDATION_MESSAGES.emailInvalid)
        .max(AUTH_EMAIL_MAX_LENGTH, VALIDATION_MESSAGES.emailTooLong),
    ),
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
  email: z.string().min(1),
  role: z.string().min(1),
  systemRole: z.enum(SYSTEM_ROLES).nullable(),
  iat: z.number(),
  exp: z.number(),
});
