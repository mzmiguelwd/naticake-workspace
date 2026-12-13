import type { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { createReportsController } from './reports.controller.js';
import { createReportsRouter } from './reports.routes.js';

export function createReportsModule(): Router {
  return createReportsRouter(createReportsController(), {
    authenticate,
    requireView: requirePermission(PERMISSIONS.reportsView),
  });
}
