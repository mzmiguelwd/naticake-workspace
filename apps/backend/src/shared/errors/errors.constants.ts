import { HTTP_STATUS } from '../http/http-status.js';

export const ERROR_CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

export const MIN_ERROR_STATUS = HTTP_STATUS.badRequest;
export const MAX_ERROR_STATUS = 599;
export const MIN_SERVER_ERROR_STATUS = HTTP_STATUS.internalServerError;

/** Stable codes the frontend can react to. */
export const COMMON_ERROR_CODES = {
  badRequest: 'BAD_REQUEST',
  unauthorized: 'UNAUTHORIZED',
  forbidden: 'FORBIDDEN',
  notFound: 'NOT_FOUND',
  tooManyRequests: 'TOO_MANY_REQUESTS',
  internal: 'INTERNAL_ERROR',
  validation: 'VALIDATION_ERROR',
  invalidJson: 'INVALID_JSON',
  payloadTooLarge: 'PAYLOAD_TOO_LARGE',
} as const;

/** Error types set by Express body parsers. */
export const BODY_PARSER_ERROR_TYPES = {
  invalidJson: 'entity.parse.failed',
  tooLarge: 'entity.too.large',
} as const;

/** Messages shown to the end user (Spanish). */
export const ERROR_MESSAGES = {
  unauthorized: 'No autenticado',
  forbidden: 'No tienes permiso para realizar esta acción',
  notFound: 'Recurso no encontrado',
  tooManyRequests: 'Demasiadas solicitudes',
  internal: 'Error interno del servidor',
  validation: 'Los datos enviados no son válidos',
  invalidJson: 'El cuerpo de la solicitud no es un JSON válido',
  payloadTooLarge: 'El cuerpo de la solicitud es demasiado grande',
  badRequest: 'Solicitud inválida',
  routeNotFound: 'Ruta no encontrada',
} as const;
