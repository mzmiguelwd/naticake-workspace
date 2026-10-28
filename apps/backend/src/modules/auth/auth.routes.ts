import { Router } from 'express';
import type { Request, RequestHandler, Response } from 'express';

import type { AuthController } from './auth.controller.js';
import { createLoginRateLimiter, createRefreshRateLimiter } from './auth.rate-limit.js';

const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

export function createOriginGuard(allowedOrigins = DEFAULT_ALLOWED_ORIGINS): RequestHandler {
  return (req: Request, res: Response, next) => {
    const origin = req.headers.origin;

    if (!origin) {
      return next();
    }

    const normalizedOrigin = new URL(origin).origin;
    const isAllowed = allowedOrigins.some((allowed) => {
      try {
        return new URL(allowed).origin === normalizedOrigin;
      } catch {
        return allowed === origin;
      }
    });

    if (!isAllowed) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN_ORIGIN',
          message: 'Origen no permitido',
          requestId: req.id,
        },
      });
      return;
    }

    return next();
  };
}

export function createAuthRouter(
  controller: AuthController,
  loginLimiter = createLoginRateLimiter(),
): Router {
  const router = Router();
  router.post('/login', loginLimiter, controller.login);
  router.post('/refresh', createRefreshRateLimiter(), createOriginGuard(), controller.refresh);
  return router;
}
