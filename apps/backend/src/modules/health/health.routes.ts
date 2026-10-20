import { Router } from 'express';

import type { HealthController } from './health.controller.js';

/** Routes only map paths to controller methods. No logic here. */
export function createHealthRouter(controller: HealthController): Router {
  const router = Router();
  router.get('/', controller.check);
  return router;
}
