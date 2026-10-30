import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from './app-error.js';

interface HttpErrorBody {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

interface HttpStatusError {
  status: number;
  type?: string;
}

function hasHttpStatus(err: unknown): err is HttpStatusError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
  );
}

/** Maps any thrown value to the HTTP error the client will receive. */
function toHttpError(err: unknown): HttpErrorBody {
  if (err instanceof AppError) {
    if (err.status >= 500) {
      return { status: err.status, code: 'INTERNAL_ERROR', message: 'Error interno del servidor' };
    }
    return { status: err.status, code: err.code, message: err.message, details: err.details };
  }

  if (err instanceof ZodError) {
    return {
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Los datos enviados no son válidos',
      details: err.issues.map((issue) => ({
        field: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    };
  }

  // Express JSON parser errors and other 4xx HTTP errors.
  if (hasHttpStatus(err)) {
    if (err.type === 'entity.parse.failed') {
      return {
        status: 400,
        code: 'INVALID_JSON',
        message: 'El cuerpo de la solicitud no es un JSON válido',
      };
    }
    if (err.type === 'entity.too.large') {
      return {
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'El cuerpo de la solicitud es demasiado grande',
      };
    }
    if (err.status >= 400 && err.status < 500) {
      return { status: err.status, code: 'BAD_REQUEST', message: 'Solicitud inválida' };
    }
  }

  // Anything else is an internal error. Its details are never sent to the client.
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Error interno del servidor' };
}

/** Turns unmatched routes into a 404 AppError. */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError('NOT_FOUND', 404, 'Ruta no encontrada'));
};

/** Global error handler. Must be registered last, after all routes. */
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const { status, code, message, details } = toHttpError(err);
  res.locals.errorCode = code;

  // 5xx errors are logged with the full stack (in the log only, never in the response).
  // 4xx errors appear in the "request completed" line with their errorCode.
  if (status >= 500) {
    req.log.error({ err, code }, 'Unhandled error or server failure');
  }

  res.status(status).json({
    code,
    message,
    error: { code, message, details, requestId: req.id },
  });
};
