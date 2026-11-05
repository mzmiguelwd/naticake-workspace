import { type PublicErrorDetails, toPublicDetails } from './public-details.js';
import { HTTP_STATUS } from '../http/http-status.js';

export type { PublicErrorDetails };

const ERROR_CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;
const MIN_ERROR_STATUS = 400;
const MAX_ERROR_STATUS = 599;

/** Default user-facing messages (Spanish). */
const DEFAULT_MESSAGES = {
  unauthorized: 'No autenticado',
  forbidden: 'No tienes permiso para realizar esta acción',
  notFound: 'Recurso no encontrado',
  tooManyRequests: 'Demasiadas solicitudes',
} as const;

/**
 * Business or request error with a stable code and an HTTP status.
 * Services throw AppError; the global error handler turns it into a response.
 *
 * `code` is a stable English identifier the frontend can rely on.
 * `message` is user-facing text, so it stays in Spanish.
 *
 * `details` reaches the client for 4xx errors. It is copied as plain JSON by
 * `toPublicDetails`: if any value inside it is not publishable, ALL of `details`
 * is dropped and the error is still sent. Convert such values before passing them.
 */
export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: PublicErrorDetails | undefined;

  constructor(
    code: string,
    status: number,
    message: string,
    details?: unknown,
    options?: { cause?: unknown },
  ) {
    super(message, options);

    if (!ERROR_CODE_PATTERN.test(code)) throw new TypeError('Invalid AppError code');
    if (!Number.isInteger(status) || status < MIN_ERROR_STATUS || status > MAX_ERROR_STATUS) {
      throw new TypeError('Invalid AppError status');
    }

    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = AppError.publish(details);
  }

  private static publish(details: unknown): PublicErrorDetails | undefined {
    try {
      return toPublicDetails(details);
    } catch {
      // Even hostile proxies must not turn public error construction into a failure.
      return undefined;
    }
  }
}

/** Stable identifiers are UPPER_SNAKE_CASE; the type rejects user-facing messages in that slot. */
type ErrorCode = Uppercase<string>;

/** Shortcuts for the most common errors. Every one takes `(code, message, details?)`. */
export const httpErrors = {
  badRequest: (code: ErrorCode, message: string, details?: unknown) =>
    new AppError(code, HTTP_STATUS.badRequest, message, details),

  unauthorized: (
    code: ErrorCode = 'UNAUTHORIZED',
    message: string = DEFAULT_MESSAGES.unauthorized,
  ) => new AppError(code, HTTP_STATUS.unauthorized, message),

  forbidden: (code: ErrorCode = 'FORBIDDEN', message: string = DEFAULT_MESSAGES.forbidden) =>
    new AppError(code, HTTP_STATUS.forbidden, message),

  notFound: (code: ErrorCode = 'NOT_FOUND', message: string = DEFAULT_MESSAGES.notFound) =>
    new AppError(code, HTTP_STATUS.notFound, message),

  conflict: (code: ErrorCode, message: string, details?: unknown) =>
    new AppError(code, HTTP_STATUS.conflict, message, details),

  unprocessable: (code: ErrorCode, message: string, details?: unknown) =>
    new AppError(code, HTTP_STATUS.unprocessable, message, details),

  tooManyRequests: (
    code: ErrorCode = 'TOO_MANY_REQUESTS',
    message: string = DEFAULT_MESSAGES.tooManyRequests,
  ) => new AppError(code, HTTP_STATUS.tooManyRequests, message),
};
