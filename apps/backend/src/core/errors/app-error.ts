/**
 * Error de negocio o de solicitud con código estable y status HTTP.
 * Los servicios lanzan AppError; el manejador global lo convierte en respuesta.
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

/** Atajos para los errores más comunes. */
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
