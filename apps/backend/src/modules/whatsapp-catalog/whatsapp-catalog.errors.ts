import { httpErrors } from '../../shared/errors/app-error.js';

export const WHATSAPP_CATALOG_ERROR_CODES = {
  syncFailed: 'CATALOG_SYNC_FAILED',
} as const;

/** Shown to the Admin (Spanish). */
const ERROR_MESSAGES = {
  /** Meta's own message says what to fix (permissions, catalog id...). */
  syncFailed: (metaMessage: string) => `Meta rechazó la sincronización: ${metaMessage}`,
} as const;

export const whatsappCatalogErrors = {
  syncFailed: (metaMessage: string) =>
    httpErrors.unprocessable(
      WHATSAPP_CATALOG_ERROR_CODES.syncFailed,
      ERROR_MESSAGES.syncFailed(metaMessage),
    ),
};
