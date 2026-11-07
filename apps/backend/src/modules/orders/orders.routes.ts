import { Router, type RequestHandler } from 'express';
import { authenticate, requirePermission } from '../auth/auth.middleware.js';
import type { createOrdersController } from './orders.controller.js';
export function createOrdersRouter(
  controller: ReturnType<typeof createOrdersController>,
  authentication: RequestHandler = authenticate,
) {
  const router = Router();
  router.use(authentication, requirePermission('orders:cancel'));
  router.get('/cancellation-context', controller.context);
  router.post('/:id/cancel', controller.cancel);
  return router;
}
