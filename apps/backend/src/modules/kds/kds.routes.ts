import { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/auth.middleware.js';
import { createKdsController } from './kds.controller.js';
import type { KdsStreamHub } from './kds.hub.js';
import type { KdsService } from './kds.service.js';

export function createKdsRouter(service: KdsService, hub: KdsStreamHub): Router {
  const router = Router();
  const controller = createKdsController(service, hub);

  router.get(
    '/queue',
    authenticate,
    requirePermission(PERMISSIONS.ordersView),
    controller.getQueue,
  );
  router.post(
    '/stream-ticket',
    authenticate,
    requirePermission(PERMISSIONS.ordersView),
    controller.createStreamTicket,
  );
  // Auth happens via single-use ticket in query string (EventSource cannot send Bearer headers).
  router.get('/stream', controller.stream);

  return router;
}
