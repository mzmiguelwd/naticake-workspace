import { Router } from 'express';

import {
  createRequestRateLimiter,
  STAFF_ROUTE_RATE_LIMITS,
} from '../../../shared/http/rate-limit.js';
import { PERMISSIONS } from '../../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../../auth/index.js';
import { NOTICES_PATHS } from './notices.constants.js';
import type { NoticesController } from './notices.controller.js';

/** POST /order-notices/:id (orders:deliver): the operator tells the customer. */
export function createOrderNoticeRouter(controller: NoticesController): Router {
  const router = Router();
  router.post(
    NOTICES_PATHS.notify,
    createRequestRateLimiter(STAFF_ROUTE_RATE_LIMITS.orderNotices),
    authenticate,
    requirePermission(PERMISSIONS.ordersDeliver),
    controller.notify,
  );
  return router;
}
