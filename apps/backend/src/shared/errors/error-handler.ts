import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

import { HTTP_STATUS } from '../http/http-status.js';
import { AppError, httpErrors } from './app-error.js';
import {
  BODY_PARSER_ERROR_TYPES,
  COMMON_ERROR_CODES,
  ERROR_MESSAGES,
  MIN_ERROR_STATUS,
  MIN_SERVER_ERROR_STATUS,
} from './errors.constants.js';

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
  status >= MIN_ERROR_STATUS && status < MIN_SERVER_ERROR_STATUS;

const isServerError = (status: number): boolean => status >= MIN_SERVER_ERROR_STATUS;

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
  return { status, code: COMMON_ERROR_CODES.internal, message: ERROR_MESSAGES.internal };
}

function fromAppError(err: AppError): HttpErrorBody {
  if (isServerError(err.status)) return internalError(err.status);

  return { status: err.status, code: err.code, message: err.message, details: err.details };
}

function fromZodError(err: ZodError): HttpErrorBody {
  return {
    status: HTTP_STATUS.unprocessable,
    code: COMMON_ERROR_CODES.validation,
    message: ERROR_MESSAGES.validation,
    details: err.issues.map((issue) => ({
      field: issue.path.map(String).join('.'),
      message: issue.message,
    })),
  };
}

/** Express body parser errors and other errors that carry an HTTP status. */
function fromHttpStatusError(err: HttpStatusError): HttpErrorBody | undefined {
  if (err.type === BODY_PARSER_ERROR_TYPES.invalidJson) {
    return {
      status: HTTP_STATUS.badRequest,
      code: COMMON_ERROR_CODES.invalidJson,
      message: ERROR_MESSAGES.invalidJson,
    };
  }

  if (err.type === BODY_PARSER_ERROR_TYPES.tooLarge) {
    return {
      status: HTTP_STATUS.payloadTooLarge,
      code: COMMON_ERROR_CODES.payloadTooLarge,
      message: ERROR_MESSAGES.payloadTooLarge,
    };
  }

  if (isClientError(err.status)) {
    return {
      status: err.status,
      code: COMMON_ERROR_CODES.badRequest,
      message: ERROR_MESSAGES.badRequest,
    };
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
  next(httpErrors.notFound(COMMON_ERROR_CODES.notFound, ERROR_MESSAGES.routeNotFound));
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
