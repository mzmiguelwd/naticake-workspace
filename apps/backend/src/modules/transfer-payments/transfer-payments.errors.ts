import { AppError, httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';

/** Stable identifiers the frontend can rely on. */
export const TRANSFER_ERROR_CODES = {
  proofNotFound: 'PROOF_NOT_FOUND',
  proofUnavailable: 'PROOF_UNAVAILABLE',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  proofNotFound: 'Comprobante no encontrado.',
  proofUnavailable:
    'No se pudo abrir el comprobante desde WhatsApp. Intenta de nuevo; si pasó más de un mes, WhatsApp ya no lo guarda.',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const transferErrors = {
  proofNotFound: () =>
    httpErrors.notFound(TRANSFER_ERROR_CODES.proofNotFound, ERROR_MESSAGES.proofNotFound),
  proofUnavailable: (cause?: unknown) =>
    new AppError(
      TRANSFER_ERROR_CODES.proofUnavailable,
      HTTP_STATUS.badGateway,
      ERROR_MESSAGES.proofUnavailable,
      undefined,
      { cause },
    ),
};
