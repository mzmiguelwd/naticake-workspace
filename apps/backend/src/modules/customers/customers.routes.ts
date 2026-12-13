import { type RequestHandler, Router } from 'express';

import { CUSTOMERS_PATHS } from './customers.constants.js';
import type { CustomersController } from './customers.controller.js';

export interface CustomersRouteGuards {
  authenticate: RequestHandler;
  /** Every route requires `customers:view`. */
  requireView: RequestHandler;
  /** Editing requires `customers:manage` too. */
  requireEdit: RequestHandler;
}

export function createCustomersRouter(
  controller: CustomersController,
  { authenticate, requireView, requireEdit }: CustomersRouteGuards,
): Router {
  const router = Router();

  router.use(authenticate, requireView);

  router.get(CUSTOMERS_PATHS.search, controller.search);
  router.get(CUSTOMERS_PATHS.detail, controller.getDetail);
  router.patch(CUSTOMERS_PATHS.detail, requireEdit, controller.update);

  return router;
}
