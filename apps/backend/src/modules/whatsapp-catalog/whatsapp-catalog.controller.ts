import type { Request, Response } from 'express';
import type { Logger } from 'pino';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { listProducts } from '../catalog/index.js';
import { MetaCatalogError } from './whatsapp-catalog.client.js';
import { whatsappCatalogErrors } from './whatsapp-catalog.errors.js';
import type { CatalogSyncService } from './whatsapp-catalog.service.js';

export function createWhatsAppCatalogController(service: CatalogSyncService, logger: Logger) {
  return {
    /** Full sync: upserts every product and deletes items that no longer exist in the app. */
    async sync(_req: Request, res: Response): Promise<void> {
      try {
        const summary = await service.syncAll(await listProducts());
        res.status(HTTP_STATUS.ok).json(summary);
      } catch (error) {
        if (!(error instanceof MetaCatalogError)) throw error;
        logger.error(
          { err: error, metaStatus: error.metaStatus },
          'WhatsApp catalog sync rejected by Meta',
        );
        throw whatsappCatalogErrors.syncFailed(error.metaMessage);
      }
    },
  };
}

export type WhatsAppCatalogController = ReturnType<typeof createWhatsAppCatalogController>;
