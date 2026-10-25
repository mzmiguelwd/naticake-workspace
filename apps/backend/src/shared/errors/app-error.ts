/**
 * Business or request error with a stable code and an HTTP status.
 * Services throw AppError; the global error handler turns it into a response.
 *
 * `code` is a stable English identifier the frontend can rely on.
 * `message` is user-facing text, so it stays in Spanish.
 * `details` may be sent to the client (e.g. validation issues): never put
 * internal data or secrets in it. Use `options.cause` for the original error.
 */
export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: unknown;

  constructor(
    code: string,
    status: number,
    message: string,
    details?: unknown,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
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
