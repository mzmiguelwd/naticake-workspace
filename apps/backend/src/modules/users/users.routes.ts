import { Router, type RequestHandler } from 'express';

import { createUsersController } from './users.controller.js';

type UsersController = ReturnType<typeof createUsersController>;

export function createUsersRouter(
  controller: UsersController,
  authenticate: RequestHandler,
  requireUsersManage: RequestHandler,
): Router {
  const router = Router();

  router.use(authenticate, requireUsersManage);

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get('/roles', controller.listRoles);
  router.patch('/:id', controller.update);
  router.patch('/:id/status', controller.updateStatus);

  return router;
}
