import { type Request, type Response, Router } from 'express';
import type { Logger } from 'pino';

import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { CATALOG_EVENTS, catalogEvents, listProducts, type ProductDto } from '../catalog/index.js';
import { createMetaCatalogClient, MetaCatalogError } from './catalog-sync.client.js';
import { type CatalogSyncService, createCatalogSyncService } from './catalog-sync.service.js';

export interface WhatsAppCatalogOptions {
  catalogId: string;
  accessToken: string;
  graphApiVersion: string;
  publicBaseUrl: string | null;
  productLink: string;
  logger: Logger;
}

export interface WhatsAppCatalogRuntime {
  catalogId: string;
  service: CatalogSyncService;
  /** POST /whatsapp-catalog/sync (settings:manage). */
  router: Router;
  /** Subscribes to app catalog changes. Returns the unsubscribe function. */
  bindCatalogEvents(): () => void;
}

export function createWhatsAppCatalog(
  options: WhatsAppCatalogOptions | null,
): WhatsAppCatalogRuntime | null {
  if (!options) return null;

  const logger = options.logger.child({ component: 'whatsapp-catalog' });
  const service = createCatalogSyncService({
    client: createMetaCatalogClient(options),
    publicBaseUrl: options.publicBaseUrl,
    productLink: options.productLink,
    logger,
  });

  const router = Router();
  router.post(
    '/sync',
    authenticate,
    requirePermission(PERMISSIONS.settingsManage),
    async (_req: Request, res: Response) => {
      try {
        const summary = await service.syncAll(await listProducts());
        res.status(HTTP_STATUS.ok).json(summary);
      } catch (error) {
        if (!(error instanceof MetaCatalogError)) throw error;
        logger.error(
          { err: error, metaStatus: error.metaStatus },
          'WhatsApp catalog sync rejected by Meta',
        );
        // Shown to the Admin as is: Meta's message says what to fix (permissions, catalog id...).
        throw httpErrors.unprocessable(
          'CATALOG_SYNC_FAILED',
          `Meta rechazó la sincronización: ${error.metaMessage}`,
        );
      }
    },
  );

  return {
    catalogId: options.catalogId,
    service,
    router,
    bindCatalogEvents() {
      const onSaved = (product: ProductDto) => {
        service.productSaved(product).catch((error: unknown) => {
          logger.error(
            { err: error, productId: product.id },
            'Could not sync product to WhatsApp catalog',
          );
        });
      };
      const onDeleted = ({ id }: { id: string }) => {
        service.productDeleted(id).catch((error: unknown) => {
          logger.error(
            { err: error, productId: id },
            'Could not remove product from WhatsApp catalog',
          );
        });
      };

      catalogEvents.on(CATALOG_EVENTS.productSaved, onSaved);
      catalogEvents.on(CATALOG_EVENTS.productDeleted, onDeleted);
      return () => {
        catalogEvents.off(CATALOG_EVENTS.productSaved, onSaved);
        catalogEvents.off(CATALOG_EVENTS.productDeleted, onDeleted);
      };
    },
  };
}
