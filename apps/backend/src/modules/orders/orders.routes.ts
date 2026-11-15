import { Router } from 'express';
import type { RequestHandler } from 'express';

import { authenticate, requirePermission } from '../auth/auth.middleware.js';
import { createOrdersController } from './orders.controller.js';
import type { OrdersService } from './orders.types.js';

export interface OrdersRouteGuards {
  authenticate?: RequestHandler;
  requireViewOrders?: RequestHandler;
}

export function createOrdersRouter(
  service: OrdersService,
  guards: OrdersRouteGuards = {},
): Router {
  const router = Router();
  const controller = createOrdersController(service);
  const authenticateHandler = guards.authenticate ?? authenticate;
  const requireViewOrdersHandler =
    guards.requireViewOrders ?? requirePermission('orders:view');

  router.get('/', authenticateHandler, requireViewOrdersHandler, controller.listOrders);
  router.get('/:id', authenticateHandler, requireViewOrdersHandler, controller.getOrderDetail);
  return router;
}
