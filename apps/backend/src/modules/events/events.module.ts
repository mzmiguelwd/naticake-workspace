import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import {
  createImageLifecycle,
  type ImageStorage,
  unconfiguredImageStorage,
} from '../catalog/index.js';
import { createEventsController } from './events.controller.js';
import { eventsRepository } from './events.repository.js';
import { createEventsRouter } from './events.routes.js';
import { createEventsService } from './events.service.js';

const EVENTS_STORAGE_FOLDER = 'events';
const IMAGE_CLEANUP_FAILED = 'Could not remove an event image';

export function createEventsModule({
  imageStorage = unconfiguredImageStorage,
}: { imageStorage?: ImageStorage } = {}) {
  const images = createImageLifecycle(imageStorage, {
    folder: EVENTS_STORAGE_FOLDER,
    cleanupFailedMessage: IMAGE_CLEANUP_FAILED,
  });
  const eventsService = createEventsService(eventsRepository, images);

  return createEventsRouter(createEventsController(eventsService), {
    authenticate,
    requireView: requirePermission(PERMISSIONS.eventsView),
    requireManage: requirePermission(PERMISSIONS.eventsManage),
  });
}
