import { Router } from 'express';
import type { RequestHandler } from 'express';

import { AppError } from '../../shared/errors/app-error.js';
import type { AuthController } from './auth.controller.js';
import { createLoginRateLimiter, createRefreshRateLimiter } from './auth.rate-limit.js';
import { authenticate } from './auth.middleware.js';

// Used when no list is injected (local development and tests). Production always
// injects ALLOWED_ORIGINS, which env.ts requires when NODE_ENV is production.
const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

/** Returns the normalized origin, or null when the value is not a valid URL. */
function parseOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

/**
 * Rejects requests whose Origin header is not on the allowed list (RF-HT07-6).
 * A malformed Origin (including the literal "null") is rejected, never a 500.
 * A request without Origin is allowed: browsers always send it on cross-site POSTs,
 * and the refresh cookie is SameSite=Strict, so only non-browser clients omit it.
 */
export function createOriginGuard(
  allowedOrigins: string[] = DEFAULT_ALLOWED_ORIGINS,
): RequestHandler {
  const allowed = new Set(allowedOrigins);

  return (req, _res, next) => {
    const origin = req.headers.origin;
    if (origin === undefined) {
      next();
      return;
    }

    const normalized = parseOrigin(origin);
    if (normalized === null || !allowed.has(normalized)) {
      next(new AppError('FORBIDDEN_ORIGIN', 403, 'Origen no permitido'));
      return;
    }

    next();
  };
}

export function createAuthRouter(
  controller: AuthController,
  loginLimiter = createLoginRateLimiter(),
  allowedOrigins: string[] = DEFAULT_ALLOWED_ORIGINS,
  authenticateHandler: RequestHandler = authenticate,
): Router {
  const router = Router();
  // One limiter and one guard shared by every cookie route, so the counters add up per IP.
  const cookieRouteLimiter = createRefreshRateLimiter();
  const originGuard = createOriginGuard(allowedOrigins);

  router.post('/login', loginLimiter, controller.login);
  router.post('/refresh', cookieRouteLimiter, originGuard, controller.refresh);
  router.post('/logout', cookieRouteLimiter, originGuard, controller.logout);
  router.get('/me', authenticateHandler, controller.me);
  return router;
}
