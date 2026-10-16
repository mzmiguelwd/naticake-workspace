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

function toHttpError(err: unknown): HttpErrorBody {
  if (err instanceof AppError) {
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

  // Errores del parser de JSON de Express y otros errores HTTP de 4xx
  if (hasHttpStatus(err)) {
    if (err.type === 'entity.parse.failed') {
      return { status: 400, code: 'INVALID_JSON', message: 'El cuerpo de la solicitud no es un JSON válido' };
    }
    if (err.type === 'entity.too.large') {
      return { status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'El cuerpo de la solicitud es demasiado grande' };
    }
    if (err.status >= 400 && err.status < 500) {
      return { status: err.status, code: 'BAD_REQUEST', message: 'Solicitud inválida' };
    }
  }

  // Cualquier otra cosa: error interno. Nunca se expone el detalle al cliente.
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Error interno del servidor' };
}

/** Convierte las rutas inexistentes en un AppError 404. */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError('NOT_FOUND', 404, 'Ruta no encontrada'));
};

/** Manejador global. Debe registrarse al final, después de todas las rutas. */
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const { status, code, message, details } = toHttpError(err);
  res.locals.errorCode = code;

  // Los 5xx se registran con la traza completa (solo en el log, nunca en la respuesta).
  // Los 4xx quedan registrados en la línea "request completed" con su errorCode.
  if (status >= 500) {
    req.log.error({ err, code }, 'Error no controlado o fallo del servidor');
  }

  res.status(status).json({ error: { code, message, details, requestId: req.id } });
};
