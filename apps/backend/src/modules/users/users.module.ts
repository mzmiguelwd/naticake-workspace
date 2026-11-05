import type { Router } from 'express';

import { authenticate, requirePermission } from '../auth/auth.middleware.js';
import { createUsersController } from './users.controller.js';
import { createUsersRouter } from './users.routes.js';

const USERS_MANAGE_PERMISSION = 'users:manage';

export function createUsersModule(): Router {
  const controller = createUsersController();

  return createUsersRouter(controller, authenticate, requirePermission(USERS_MANAGE_PERMISSION));
}
