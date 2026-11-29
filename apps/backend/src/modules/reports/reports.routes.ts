import { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/auth.middleware.js';
import { createReportsController } from './reports.controller.js';

export function createReportsRouter(): Router {
  const router = Router();
  const controller = createReportsController();

  router.use(authenticate, requirePermission(PERMISSIONS.reportsView));

  router.get('/sales', controller.getSales);
  router.get('/retention', controller.getRetention);
  router.get('/preparation-times', controller.getPreparationTimes);

  return router;
}
