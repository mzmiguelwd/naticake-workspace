import { type RequestHandler, Router } from 'express';

import { createUsersController } from './users.controller.js';

type UsersController = ReturnType<typeof createUsersController>;

export function createUsersRouter(
  controller: UsersController,
  authenticate: RequestHandler,
  requireUsersManage: RequestHandler,
): Router {
  const router = Router();

  // Personal profile: any authenticated user can access their own data.
  router.get('/me', authenticate, controller.getMe);

  // User administration: requires usersManage.
  router.use(authenticate, requireUsersManage);

  // Static paths first: "/roles" must never be read as an "/:id".
  router.get('/roles', controller.listRoles);
  router.get('/', controller.list);
  router.post('/', controller.create);
  router.patch('/:id', controller.update);
  router.patch('/:id/status', controller.updateStatus);
  router.delete('/:id', controller.remove);

  return router;
}
