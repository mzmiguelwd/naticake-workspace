import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { createEventsController } from './events.controller.js';
import { eventsRepository } from './events.repository.js';
import { createEventsRouter } from './events.routes.js';
import { createEventsService } from './events.service.js';

export function createEventsModule() {
  const eventsService = createEventsService(eventsRepository);

  return createEventsRouter(createEventsController(eventsService), {
    authenticate,
    requireView: requirePermission(PERMISSIONS.eventsView),
    requireManage: requirePermission(PERMISSIONS.eventsManage),
  });
}
