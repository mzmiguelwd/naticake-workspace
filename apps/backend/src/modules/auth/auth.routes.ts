import type { RequestHandler } from 'express';
import { Router } from 'express';

import type { AuthController } from './auth.controller.js';
import { createOriginGuard } from './auth.origin-guard.js';
import { createRefreshRateLimiter } from './auth.rate-limit.js';

export function createAuthRouter(
  controller: AuthController,
  loginLimiter: RequestHandler,
  authenticate: RequestHandler,
  allowedOrigins?: string[],
): Router {
  const router = Router();
  // One limiter and one guard shared by every cookie route, so the counters add up per IP.
  const cookieRouteLimiter = createRefreshRateLimiter();
  const originGuard = createOriginGuard(allowedOrigins);

  router.post('/login', loginLimiter, controller.login);
  router.post('/refresh', cookieRouteLimiter, originGuard, controller.refresh);
  router.post('/logout', cookieRouteLimiter, originGuard, controller.logout);
  router.get('/me', authenticate, controller.me);

  return router;
}
