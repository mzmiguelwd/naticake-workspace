import type { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { createUsersController } from './users.controller.js';
import { createUsersRouter } from './users.routes.js';

export function createUsersModule(): Router {
  const controller = createUsersController();

  return createUsersRouter(controller, authenticate, requirePermission(PERMISSIONS.usersManage));
}
