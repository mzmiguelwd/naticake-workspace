import { type RequestHandler, Router } from 'express';

import { createRequestRateLimiter } from '../../shared/http/rate-limit.js';
import { PUSH_PATHS, PUSH_RATE_LIMIT } from './push.constants.js';
import type { PushController } from './push.controller.js';

/** Any signed-in staff member can turn notifications on; who receives what is decided on send. */
export function createPushRouter(controller: PushController, authenticate: RequestHandler): Router {
  const router = Router();
  const guard = [createRequestRateLimiter(PUSH_RATE_LIMIT), authenticate];

  router.get(PUSH_PATHS.config, ...guard, controller.config);
  router.post(PUSH_PATHS.subscriptions, ...guard, controller.subscribe);
  router.delete(PUSH_PATHS.subscriptions, ...guard, controller.unsubscribe);

  return router;
}
