import { isCredentialKey, isPersonalDataKey } from '../sensitive-keys.js';

/** Public details must be deliberately selected; JSON compatibility is not a privacy guarantee. */
export type PublicErrorDetails =
  | null
  | boolean
  | number
  | string
  | PublicErrorDetails[]
  | {
      [key: string]: PublicErrorDetails;
    };

/** Snapshot only plain JSON data. Reject cycles, accessors and custom serializers. */
function publicDetails(
  value: unknown,
  ancestors = new Set<object>(),
  depth = 0,
): PublicErrorDetails | undefined {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'object' || depth > 16 || ancestors.has(value)) return undefined;
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    Object.getPrototypeOf(value) !== null
  )
    return undefined;
  ancestors.add(value);
  try {
    const result: Record<string, PublicErrorDetails> = {};
    const array: PublicErrorDetails[] = [];
    for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(value))) {
      if (Array.isArray(value) && key === 'length') continue;
      if (!descriptor.enumerable) continue;
      if (!('value' in descriptor)) return undefined;
      const item =
        isCredentialKey(key) || isPersonalDataKey(key)
          ? '[REDACTED]'
          : publicDetails(descriptor.value, ancestors, depth + 1);
      if (item === undefined) return undefined;
      if (Array.isArray(value)) array.push(item);
      else Object.defineProperty(result, key, { value: item, enumerable: true });
    }
    return Array.isArray(value) ? array : result;
  } finally {
    ancestors.delete(value);
  }
}

/**
 * Business or request error with a stable code and an HTTP status.
 * Services throw AppError; the global error handler turns it into a response.
 *
 * `code` is a stable English identifier the frontend can rely on.
 * `message` is user-facing text, so it stays in Spanish.
 *
 * `details` is copied as plain JSON data and reaches the client for 4xx errors.
 * If ANY value inside it is not plain JSON (a Date, a Prisma Decimal, a Map, a BigInt),
 * or there is a cycle, an accessor or excessive depth, ALL of `details` is dropped
 * (`undefined`) and the error is still sent. Convert such values before passing them.
 * Keys that look like credentials, phones or emails are redacted.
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
    if (!/^[A-Z][A-Z0-9_]*$/.test(code)) throw new TypeError('Invalid AppError code');
    if (!Number.isInteger(status) || status < 400 || status > 599)
      throw new TypeError('Invalid AppError status');
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    try {
      this.details = publicDetails(details);
    } catch {
      // Even hostile proxies must not turn public error construction into a failure.
      this.details = undefined;
    }
  }
}

/** Shortcuts for the most common errors. */
export const httpErrors = {
  badRequest: (code: string, message: string, details?: unknown) =>
    new AppError(code, 400, message, details),
  unauthorized: (message = 'No autenticado', code = 'UNAUTHORIZED') =>
    new AppError(code, 401, message),
  forbidden: (message = 'No tienes permiso para realizar esta acción', code = 'FORBIDDEN') =>
    new AppError(code, 403, message),
  notFound: (message = 'Recurso no encontrado', code = 'NOT_FOUND') =>
    new AppError(code, 404, message),
  conflict: (code: string, message: string, details?: unknown) =>
    new AppError(code, 409, message, details),
  unprocessable: (code: string, message: string, details?: unknown) =>
    new AppError(code, 422, message, details),
  tooManyRequests: (message = 'Demasiadas solicitudes', code = 'TOO_MANY_REQUESTS') =>
    new AppError(code, 429, message),
};
