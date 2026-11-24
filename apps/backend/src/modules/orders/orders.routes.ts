import { Router, type RequestHandler } from 'express';

import { ORDERS_PATHS } from './orders.constants.js';
import type { OrdersController } from './orders.controller.js';

export interface OrdersRouteGuards {
  authenticate: RequestHandler;
  /** Listing and reading orders requires `orders:view`. */
  requireView: RequestHandler;
  /** Creating orders requires `orders:create`. */
  requireCreate: RequestHandler;
  /** Rejects with 403 before validating the body, for the cancellation routes. */
  requireCancel: RequestHandler;
  requireConfirmPayment: RequestHandler;
  requireEdit: RequestHandler;
}

export function createOrdersRouter(
  controller: OrdersController,
  {
    authenticate,
    requireView,
    requireCreate,
    requireCancel,
    requireConfirmPayment,
    requireEdit,
  }: OrdersRouteGuards,
): Router {
  const router = Router();

  router.use(authenticate);

  router.get(ORDERS_PATHS.list, requireView, controller.list);
  router.post(ORDERS_PATHS.create, requireCreate, controller.create);

  // Declared before the `/:id` route so "cancellation-context" is never read as an id.
  router.get(ORDERS_PATHS.cancellationContext, requireCancel, controller.cancellationContext);
  router.get(ORDERS_PATHS.detail, requireView, controller.detail);
  router.post(ORDERS_PATHS.cancel, requireCancel, controller.cancel);
  // Each transition checks its own permission inside the state machine.
  router.post(ORDERS_PATHS.transition, controller.transition);
  router.patch(ORDERS_PATHS.detail, requireEdit, controller.update);
  router.post(ORDERS_PATHS.payments, requireConfirmPayment, controller.recordPayments);

  return router;
}
