import { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { KDS_PATHS } from './kds.constants.js';
import { createKdsController } from './kds.controller.js';
import type { KdsStreamHub } from './kds.hub.js';
import type { KdsService } from './kds.service.js';

export function createKdsRouter(service: KdsService, hub: KdsStreamHub): Router {
  const router = Router();
  const controller = createKdsController(service, hub);

  // kds:view is the permission of the Cocina screen, the only client of these routes.
  const canViewKitchen = [authenticate, requirePermission(PERMISSIONS.kdsView)];

  router.get(KDS_PATHS.queue, ...canViewKitchen, controller.getQueue);
  router.post(KDS_PATHS.streamTicket, ...canViewKitchen, controller.createStreamTicket);
  // Auth happens via single-use ticket in query string (EventSource cannot send Bearer headers).
  router.get(KDS_PATHS.stream, controller.stream);

  return router;
}
