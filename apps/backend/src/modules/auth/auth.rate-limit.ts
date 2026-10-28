import { ipKeyGenerator, rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';

export const LOGIN_WINDOW_MS = 15 * 60 * 1_000;
export const LOGIN_FAILURE_LIMIT = 5;
export const REFRESH_WINDOW_MS = 60 * 1_000;
export const REFRESH_LIMIT = 60;

interface CreateRateLimitConfig {
  windowMs: number;
  limit: number;
  errorCode: string;
  message: string;
  keyGenerator?: (req: Parameters<RateLimitRequestHandler>[0]) => string;
  skipSuccessfulRequests?: boolean;
}

export function createRouteRateLimiter({
  windowMs,
  limit,
  errorCode,
  message,
  keyGenerator,
  skipSuccessfulRequests = true,
}: CreateRateLimitConfig): RateLimitRequestHandler {
  return rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: keyGenerator ?? ((req) => ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown')),
    handler: (req, res) => {
      res.locals.errorCode = errorCode;
      res.status(429).json({
        error: {
          code: errorCode,
          message,
          requestId: req.id,
        },
      });
    },
  });
}

export function createLoginRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    windowMs: LOGIN_WINDOW_MS,
    limit: LOGIN_FAILURE_LIMIT,
    errorCode: 'TOO_MANY_LOGIN_ATTEMPTS',
    message: 'Demasiados intentos',
    keyGenerator: (req) => {
      const ip = ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown');
      const email =
        typeof req.body?.email === 'string'
          ? req.body.email.trim().toLowerCase()
          : 'invalid-email';
      return `${ip}:${email}`;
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
