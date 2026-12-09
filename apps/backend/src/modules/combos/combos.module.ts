import type { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { createCombosController } from './combos.controller.js';
import { createCombosRouter } from './combos.routes.js';

export function createCombosModule(): Router {
  return createCombosRouter(createCombosController(), {
    authenticate,
    requireView: requirePermission(PERMISSIONS.combosView),
    requireManage: requirePermission(PERMISSIONS.combosManage),
  });
}
