import { Router, type RequestHandler } from 'express';

import { EVENTS_PATHS } from './events.constants.js';
import type { EventsController } from './events.controller.js';

export interface EventsRouteGuards {
  authenticate: RequestHandler;
  /** Listing and reading events requires `events:view`. */
  requireView: RequestHandler;
  /** Creating, updating and closing events requires `events:manage`. */
  requireManage: RequestHandler;
}

export function createEventsRouter(
  controller: EventsController,
  { authenticate, requireView, requireManage }: EventsRouteGuards,
): Router {
  const router = Router();

  router.use(authenticate);

  router.get(EVENTS_PATHS.list, requireView, controller.list);
  router.get(EVENTS_PATHS.detail, requireView, controller.detail);
  router.post(EVENTS_PATHS.create, requireManage, controller.create);
  router.patch(EVENTS_PATHS.update, requireManage, controller.update);
  router.patch(EVENTS_PATHS.updateStatus, requireManage, controller.updateStatus);
  router.delete(EVENTS_PATHS.remove, requireManage, controller.remove);

  return router;
}
