import type { Router } from 'express';
import type { Logger } from 'pino';

import { createMetaCatalogClient } from './whatsapp-catalog.client.js';
import { createWhatsAppCatalogController } from './whatsapp-catalog.controller.js';
import { bindCatalogEvents } from './whatsapp-catalog.events.js';
import { createWhatsAppCatalogRouter } from './whatsapp-catalog.routes.js';
import { type CatalogSyncService, createCatalogSyncService } from './whatsapp-catalog.service.js';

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

  const router = createWhatsAppCatalogRouter(createWhatsAppCatalogController(service, logger));

  return {
    catalogId: options.catalogId,
    service,
    router,
    bindCatalogEvents: () => bindCatalogEvents(service, logger),
  };
}
