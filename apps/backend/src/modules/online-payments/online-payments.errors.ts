import { httpErrors } from '../../shared/errors/app-error.js';

export const ONLINE_PAYMENTS_ERROR_CODES = {
  invalidEvent: 'INVALID_EVENT',
  invalidEventSignature: 'INVALID_EVENT_SIGNATURE',
  paymentLinkNotFound: 'PAYMENT_LINK_NOT_FOUND',
  rateLimited: 'PAYMENTS_RATE_LIMITED',
} as const;

/** Messages returned to the caller (Spanish). */
const ERROR_MESSAGES = {
  invalidEvent: 'Evento inválido.',
  invalidEventSignature: 'Firma inválida.',
  paymentLinkNotFound: 'Link de pago no encontrado.',
  rateLimited: 'Demasiadas solicitudes.',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const onlinePaymentsErrors = {
  rateLimitedMessage: ERROR_MESSAGES.rateLimited,
  invalidEvent: () =>
    httpErrors.badRequest(ONLINE_PAYMENTS_ERROR_CODES.invalidEvent, ERROR_MESSAGES.invalidEvent),
  invalidEventSignature: () =>
    httpErrors.unauthorized(
      ONLINE_PAYMENTS_ERROR_CODES.invalidEventSignature,
      ERROR_MESSAGES.invalidEventSignature,
    ),
  paymentLinkNotFound: () =>
    httpErrors.notFound(
      ONLINE_PAYMENTS_ERROR_CODES.paymentLinkNotFound,
      ERROR_MESSAGES.paymentLinkNotFound,
    ),
};
