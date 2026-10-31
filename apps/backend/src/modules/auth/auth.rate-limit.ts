import { ipKeyGenerator, rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';
import type { Request } from 'express';

import { AppError } from '../../shared/errors/app-error.js';

export const GLOBAL_WINDOW_MS = 60 * 1_000;
export const GLOBAL_LIMIT = 100;
export const LOGIN_WINDOW_MS = 15 * 60 * 1_000;
export const LOGIN_FAILURE_LIMIT = 5;
export const REFRESH_WINDOW_MS = 60 * 1_000;
export const REFRESH_LIMIT = 60;

interface CreateRateLimitConfig {
  windowMs: number;
  limit: number;
  errorCode: string;
  message: string;
  keyGenerator?: (req: Request) => string;
  skipSuccessfulRequests?: boolean;
  skip?: (req: Request) => boolean;
}

/** Client IP as seen through the configured trusted proxies (see trust proxy in app.ts). */
function clientIp(req: Request): string {
  return ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown');
}

export function createRouteRateLimiter({
  windowMs,
  limit,
  errorCode,
  message,
  keyGenerator = clientIp,
  skipSuccessfulRequests = true,
  skip,
}: CreateRateLimitConfig): RateLimitRequestHandler {
  return rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator,
    skip,
    // Goes through errorHandler: standard envelope, errorCode in the request log.
    handler: (_req, _res, next) => {
      next(new AppError(errorCode, 429, message));
    },
  });
}

/** General API limit per IP. /health is excluded: Render probes it and must never get a 429. */
export function createGlobalRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    windowMs: GLOBAL_WINDOW_MS,
    limit: GLOBAL_LIMIT,
    errorCode: 'TOO_MANY_REQUESTS',
    message: 'Demasiadas solicitudes',
    skipSuccessfulRequests: false,
    skip: (req) => req.path === '/health',
  });
}

export function createLoginRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    windowMs: LOGIN_WINDOW_MS,
    limit: LOGIN_FAILURE_LIMIT,
    errorCode: 'TOO_MANY_LOGIN_ATTEMPTS',
    message: 'Demasiados intentos',
    keyGenerator: (req) => {
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : 'invalid-email';
      return `${clientIp(req)}:${email}`;
    },
    skipSuccessfulRequests: true,
  });
}

export function createRefreshRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    windowMs: REFRESH_WINDOW_MS,
    limit: REFRESH_LIMIT,
    errorCode: 'TOO_MANY_REFRESH_ATTEMPTS',
    message: 'Demasiadas solicitudes',
    skipSuccessfulRequests: false,
  });
}
