import { AppError, httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';

/** Stable identifiers. Meta is the only caller, so messages stay short. */
export const WHATSAPP_ERROR_CODES = {
  notConfigured: 'WHATSAPP_NOT_CONFIGURED',
  invalidSignature: 'WHATSAPP_INVALID_SIGNATURE',
  verificationFailed: 'WHATSAPP_VERIFICATION_FAILED',
  rateLimited: 'WHATSAPP_RATE_LIMITED',
} as const;

const ERROR_MESSAGES = {
  notConfigured: 'El canal de WhatsApp no está configurado.',
  invalidSignature: 'Firma inválida.',
  verificationFailed: 'Token de verificación inválido.',
  rateLimited: 'Demasiadas solicitudes.',
} as const;

export const whatsappErrors = {
  notConfigured: () =>
    new AppError(
      WHATSAPP_ERROR_CODES.notConfigured,
      HTTP_STATUS.serviceUnavailable,
      ERROR_MESSAGES.notConfigured,
    ),

  invalidSignature: () =>
    httpErrors.unauthorized(WHATSAPP_ERROR_CODES.invalidSignature, ERROR_MESSAGES.invalidSignature),

  verificationFailed: () =>
    httpErrors.forbidden(
      WHATSAPP_ERROR_CODES.verificationFailed,
      ERROR_MESSAGES.verificationFailed,
    ),

  rateLimitedMessage: ERROR_MESSAGES.rateLimited,
};

/** Raised by the Cloud API client when Meta answers with an error. */
/** `metaStatus`, not `status`: the global error handler reads `status` as this API's response code. */
export class WhatsAppApiError extends Error {
  readonly metaStatus: number;
  readonly metaCode: number | undefined;

  constructor(metaStatus: number, metaCode: number | undefined, message: string) {
    super(message);
    this.name = 'WhatsAppApiError';
    this.metaStatus = metaStatus;
    this.metaCode = metaCode;
  }
}
