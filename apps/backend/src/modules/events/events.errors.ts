import { httpErrors } from '../../shared/errors/app-error.js';

/** Stable identifiers the frontend can rely on. */
export const EVENT_ERROR_CODES = {
  notFound: 'EVENT_NOT_FOUND',
  invalidDateRange: 'EVENT_INVALID_DATE_RANGE',
  hasOrders: 'EVENT_HAS_ORDERS',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  notFound: 'Evento no encontrado.',
  invalidDateRange: 'La fecha de finalización debe ser posterior a la fecha de inicio.',
  hasOrders: 'No se puede eliminar un evento con pedidos asociados. Ciérralo en su lugar.',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const eventsErrors = {
  notFound: () => httpErrors.notFound(EVENT_ERROR_CODES.notFound, ERROR_MESSAGES.notFound),

  invalidDateRange: () =>
    httpErrors.unprocessable(EVENT_ERROR_CODES.invalidDateRange, ERROR_MESSAGES.invalidDateRange),

  hasOrders: () => httpErrors.conflict(EVENT_ERROR_CODES.hasOrders, ERROR_MESSAGES.hasOrders),
};
