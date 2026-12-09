import { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import type { WhatsAppCatalogController } from './whatsapp-catalog.controller.js';

export const WHATSAPP_CATALOG_PATHS = { sync: '/sync' } as const;

/** POST /whatsapp-catalog/sync (settings:manage). */
export function createWhatsAppCatalogRouter(controller: WhatsAppCatalogController): Router {
  const router = Router();
  router.post(
    WHATSAPP_CATALOG_PATHS.sync,
    authenticate,
    requirePermission(PERMISSIONS.settingsManage),
    controller.sync,
  );
  return router;
}
