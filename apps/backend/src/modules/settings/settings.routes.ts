import { type RequestHandler, Router } from 'express';

import { SETTINGS_PATHS } from './settings.constants.js';
import type { SettingsController } from './settings.controller.js';

/** True for the request that may carry the public page photos (base64), which needs a larger body. */
export function isPageSettingsMutation(method: string, path: string): boolean {
  return method === 'PATCH' && path === `/settings${SETTINGS_PATHS.business}`;
}

export interface SettingsRouteGuards {
  authenticate: RequestHandler;
  /** Reading and changing the business configuration requires `settings:manage`. */
  requireManage: RequestHandler;
}

export function createSettingsRouter(
  controller: SettingsController,
  { authenticate, requireManage }: SettingsRouteGuards,
): Router {
  const router = Router();

  router.use(authenticate, requireManage);

  router.get(SETTINGS_PATHS.business, controller.getBusiness);
  router.patch(SETTINGS_PATHS.business, controller.updateBusiness);
  router.put(SETTINGS_PATHS.weeklyHours, controller.updateWeeklyHours);
  router.put(SETTINGS_PATHS.exception, controller.upsertException);
  router.delete(SETTINGS_PATHS.exception, controller.removeException);

  return router;
}
