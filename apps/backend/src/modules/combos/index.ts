import type { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/auth.middleware.js';
import { createCombosController } from './combos.controller.js';
import { createCombosRouter } from './combos.routes.js';

export function createCombosModule(): Router {
  const controller = createCombosController();
  return createCombosRouter(controller, {
    authenticate,
    requireView: requirePermission(PERMISSIONS.combosView),
    requireManage: requirePermission(PERMISSIONS.combosManage),
  });
}
