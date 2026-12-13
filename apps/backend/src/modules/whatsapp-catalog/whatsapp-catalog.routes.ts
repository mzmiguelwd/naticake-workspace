import { Router } from 'express';

import { createRequestRateLimiter, STAFF_ROUTE_RATE_LIMITS } from '../../shared/http/rate-limit.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import type { WhatsAppCatalogController } from './whatsapp-catalog.controller.js';

export const WHATSAPP_CATALOG_PATHS = { sync: '/sync' } as const;

/** POST /whatsapp-catalog/sync (settings:manage). */
export function createWhatsAppCatalogRouter(controller: WhatsAppCatalogController): Router {
  const router = Router();
  router.post(
    WHATSAPP_CATALOG_PATHS.sync,
    createRequestRateLimiter(STAFF_ROUTE_RATE_LIMITS.catalogSync),
    authenticate,
    requirePermission(PERMISSIONS.settingsManage),
    controller.sync,
  );
  return router;
}
