import { ipKeyGenerator, rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';

export const LOGIN_WINDOW_MS = 15 * 60 * 1_000;
export const LOGIN_FAILURE_LIMIT = 5;

export function createLoginRateLimiter(): RateLimitRequestHandler {
  return rateLimit({
    windowMs: LOGIN_WINDOW_MS,
    limit: LOGIN_FAILURE_LIMIT,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => {
      const ip = ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? 'unknown');
      const email =
        typeof req.body?.email === 'string'
          ? req.body.email.trim().toLowerCase()
          : 'invalid-email';
      return `${ip}:${email}`;
    },
    handler: (req, res) => {
      res.locals.errorCode = 'TOO_MANY_LOGIN_ATTEMPTS';
      res.status(429).json({
        error: {
          code: 'TOO_MANY_LOGIN_ATTEMPTS',
          message: 'Demasiados intentos',
          requestId: req.id,
        },
      });
    },
  });
}
