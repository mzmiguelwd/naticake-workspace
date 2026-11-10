import { z } from 'zod';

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
