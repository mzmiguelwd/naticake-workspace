import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

import { AppError, httpErrors } from './app-error.js';
import { HTTP_STATUS } from '../http/http-status.js';

const CLIENT_ERROR_MIN_STATUS = 400;
const SERVER_ERROR_MIN_STATUS = 500;

/** Error types set by Express body parsers. */
const BODY_PARSER_ERROR = {
  invalidJson: 'entity.parse.failed',
  tooLarge: 'entity.too.large',
} as const;

/** Messages shown to the end user (Spanish). */
const USER_MESSAGES = {
  internal: 'Error interno del servidor',
  validation: 'Los datos enviados no son válidos',
  invalidJson: 'El cuerpo de la solicitud no es un JSON válido',
  payloadTooLarge: 'El cuerpo de la solicitud es demasiado grande',
  badRequest: 'Solicitud inválida',
  routeNotFound: 'Ruta no encontrada',
} as const;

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

const isClientError = (status: number): boolean =>
  status >= CLIENT_ERROR_MIN_STATUS && status < SERVER_ERROR_MIN_STATUS;

const isServerError = (status: number): boolean => status >= SERVER_ERROR_MIN_STATUS;

function hasHttpStatus(err: unknown): err is HttpStatusError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
  );
}

/** Anything unexpected: its details are never sent to the client. */
function internalError(status: number = HTTP_STATUS.internalServerError): HttpErrorBody {
  return { status, code: 'INTERNAL_ERROR', message: USER_MESSAGES.internal };
}

function fromAppError(err: AppError): HttpErrorBody {
  if (isServerError(err.status)) return internalError(err.status);

  return { status: err.status, code: err.code, message: err.message, details: err.details };
}

function fromZodError(err: ZodError): HttpErrorBody {
  return {
    status: HTTP_STATUS.unprocessable,
    code: 'VALIDATION_ERROR',
    message: USER_MESSAGES.validation,
    details: err.issues.map((issue) => ({
      field: issue.path.map(String).join('.'),
      message: issue.message,
    })),
  };
}

/** Express body parser errors and other errors that carry an HTTP status. */
function fromHttpStatusError(err: HttpStatusError): HttpErrorBody | undefined {
  if (err.type === BODY_PARSER_ERROR.invalidJson) {
    return {
      status: HTTP_STATUS.badRequest,
      code: 'INVALID_JSON',
      message: USER_MESSAGES.invalidJson,
    };
  }

  if (err.type === BODY_PARSER_ERROR.tooLarge) {
    return {
      status: HTTP_STATUS.payloadTooLarge,
      code: 'PAYLOAD_TOO_LARGE',
      message: USER_MESSAGES.payloadTooLarge,
    };
  }

  if (isClientError(err.status)) {
    return { status: err.status, code: 'BAD_REQUEST', message: USER_MESSAGES.badRequest };
  }

  return undefined;
}

/** Maps any thrown value to the HTTP error the client will receive. */
function toHttpError(err: unknown): HttpErrorBody {
  if (err instanceof AppError) return fromAppError(err);
  if (err instanceof ZodError) return fromZodError(err);
  if (hasHttpStatus(err)) return fromHttpStatusError(err) ?? internalError();

  return internalError();
}

/** Turns unmatched routes into a 404 AppError. */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(httpErrors.notFound('NOT_FOUND', USER_MESSAGES.routeNotFound));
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
  if (isServerError(status)) {
    req.log.error({ err, code }, 'Unhandled error or server failure');
  }

  res.status(status).json({ error: { code, message, details, requestId: req.id } });
};
