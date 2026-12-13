import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { createSettingsController } from './settings.controller.js';
import { settingsRepository } from './settings.repository.js';
import { createSettingsRouter } from './settings.routes.js';
import { createSettingsService } from './settings.service.js';

/** Shared instance: the bot reads the schedule and settings through this service. */
export const settingsService = createSettingsService(settingsRepository);

export function createSettingsModule() {
  return createSettingsRouter(createSettingsController(settingsService), {
    authenticate,
    requireManage: requirePermission(PERMISSIONS.settingsManage),
  });
}
