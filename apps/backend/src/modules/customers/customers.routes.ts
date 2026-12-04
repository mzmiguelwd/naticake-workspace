import { type RequestHandler, Router } from 'express';

import type { CustomersController } from './customers.controller.js';

export function createCustomersRouter(
  controller: CustomersController,
  authenticate: RequestHandler,
  requireCustomersView: RequestHandler,
  requireCustomersEdit: RequestHandler,
): Router {
  const router = Router();

  router.use(authenticate, requireCustomersView);

  router.get('/', controller.search);
  router.get('/:phone', controller.getDetail);
  router.patch('/:phone', requireCustomersEdit, controller.update);

  return router;
}
