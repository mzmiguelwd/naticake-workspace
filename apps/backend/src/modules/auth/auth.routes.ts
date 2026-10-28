import { Router } from 'express';

import type { AuthController } from './auth.controller.js';
import { createLoginRateLimiter } from './auth.rate-limit.js';

export function createAuthRouter(
  controller: AuthController,
  loginLimiter = createLoginRateLimiter(),
): Router {
  const router = Router();
  router.post('/login', loginLimiter, controller.login);
  router.post('/refresh', controller.refresh);
  return router;
}
