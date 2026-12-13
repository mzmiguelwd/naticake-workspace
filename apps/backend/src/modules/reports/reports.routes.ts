import { type RequestHandler, Router } from 'express';

import { REPORTS_PATHS } from './reports.constants.js';
import type { ReportsController } from './reports.controller.js';

export interface ReportsRouteGuards {
  authenticate: RequestHandler;
  /** Every report requires `reports:view`. */
  requireView: RequestHandler;
}

export function createReportsRouter(
  controller: ReportsController,
  { authenticate, requireView }: ReportsRouteGuards,
): Router {
  const router = Router();

  router.use(authenticate, requireView);

  router.get(REPORTS_PATHS.sales, controller.getSales);
  router.get(REPORTS_PATHS.retention, controller.getRetention);
  router.get(REPORTS_PATHS.preparationTimes, controller.getPreparationTimes);

  return router;
}
