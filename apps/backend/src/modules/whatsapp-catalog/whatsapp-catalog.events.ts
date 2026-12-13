import type { Logger } from 'pino';

import { CATALOG_EVENTS, catalogEvents, type ProductDto } from '../catalog/index.js';
import type { CatalogSyncService } from './whatsapp-catalog.service.js';

/**
 * Mirrors app catalog changes in Meta. Runs detached: a Meta failure is logged and never
 * fails the request that saved the product (the full sync repairs any drift).
 * Returns the unsubscribe function.
 */
export function bindCatalogEvents(service: CatalogSyncService, logger: Logger): () => void {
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
      logger.error({ err: error, productId: id }, 'Could not remove product from WhatsApp catalog');
    });
  };

  catalogEvents.on(CATALOG_EVENTS.productSaved, onSaved);
  catalogEvents.on(CATALOG_EVENTS.productDeleted, onDeleted);
  return () => {
    catalogEvents.off(CATALOG_EVENTS.productSaved, onSaved);
    catalogEvents.off(CATALOG_EVENTS.productDeleted, onDeleted);
  };
}
