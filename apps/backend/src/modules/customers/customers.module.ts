import type { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { createCustomersController } from './customers.controller.js';
import { createCustomersRouter } from './customers.routes.js';

export function createCustomersModule(): Router {
  return createCustomersRouter(createCustomersController(), {
    authenticate,
    requireView: requirePermission(PERMISSIONS.customersView),
    requireEdit: requirePermission(PERMISSIONS.customersManage),
  });
}
