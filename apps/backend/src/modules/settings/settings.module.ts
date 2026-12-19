import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import {
  createImageLifecycle,
  type ImageStorage,
  unconfiguredImageStorage,
} from '../catalog/index.js';
import { PAGE_IMAGE_CLEANUP_FAILED, PAGE_IMAGES_FOLDER } from './settings.constants.js';
import { createSettingsController } from './settings.controller.js';
import { settingsRepository } from './settings.repository.js';
import { createSettingsRouter } from './settings.routes.js';
import { createSettingsService } from './settings.service.js';

/**
 * Shared instance: the bot, payments and the storefront read the schedule and settings through
 * it. It never writes photos; the router below gets its own instance with the image storage.
 */
export const settingsService = createSettingsService(settingsRepository);

export function createSettingsModule({
  imageStorage = unconfiguredImageStorage,
}: { imageStorage?: ImageStorage } = {}) {
  const images = createImageLifecycle(imageStorage, {
    folder: PAGE_IMAGES_FOLDER,
    cleanupFailedMessage: PAGE_IMAGE_CLEANUP_FAILED,
  });
  const service = createSettingsService(settingsRepository, { images });

  return createSettingsRouter(createSettingsController(service), {
    authenticate,
    requireManage: requirePermission(PERMISSIONS.settingsManage),
  });
}
