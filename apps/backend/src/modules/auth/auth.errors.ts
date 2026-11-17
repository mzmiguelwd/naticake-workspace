import { httpErrors } from '../../shared/errors/app-error.js';

/** Stable identifiers the frontend can rely on. */
export const AUTH_ERROR_CODES = {
  invalidCredentials: 'INVALID_CREDENTIALS',
  invalidRefreshToken: 'INVALID_REFRESH_TOKEN',
  unauthenticated: 'UNAUTHORIZED',
  forbiddenOrigin: 'FORBIDDEN_ORIGIN',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  invalidCredentials: 'Credenciales inválidas',
  invalidRefreshToken: 'Sesión inválida',
  unauthenticated: 'No autenticado',
  forbiddenOrigin: 'Origen no permitido',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const authErrors = {
  invalidCredentials: () =>
    httpErrors.unauthorized(AUTH_ERROR_CODES.invalidCredentials, ERROR_MESSAGES.invalidCredentials),

  /** One answer for missing, unknown, expired, revoked and reused tokens: the cause is never revealed. */
  invalidRefreshToken: () =>
    httpErrors.unauthorized(
      AUTH_ERROR_CODES.invalidRefreshToken,
      ERROR_MESSAGES.invalidRefreshToken,
    ),

  /** One generic answer for every authentication failure: the cause is never revealed. */
  unauthenticated: () =>
    httpErrors.unauthorized(AUTH_ERROR_CODES.unauthenticated, ERROR_MESSAGES.unauthenticated),

  forbiddenOrigin: () =>
    httpErrors.forbidden(AUTH_ERROR_CODES.forbiddenOrigin, ERROR_MESSAGES.forbiddenOrigin),
};
