import type { Router } from 'express';

import { authenticate, requirePermission } from '../auth/auth.middleware.js';
import { createUsersController } from './users.controller.js';
import { createUsersRouter } from './users.routes.js';

export function createUsersModule(): Router {
  const controller = createUsersController();

  return createUsersRouter(controller, authenticate, requirePermission('users:manage'));
}
