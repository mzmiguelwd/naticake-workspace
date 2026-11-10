import type { Request } from 'express';
import { ipKeyGenerator, rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';

import { httpErrors } from '../errors/app-error.js';

const MILLISECONDS_PER_SECOND = 1_000;
const SECONDS_PER_MINUTE = 60;

export const MINUTE_MS = SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;

export const GLOBAL_RATE_LIMIT = { windowMs: MINUTE_MS, limit: 100 } as const;
export const GLOBAL_RATE_LIMIT_ERROR_CODE = 'TOO_MANY_REQUESTS';

/** Message shown to the end user (Spanish). */
export const TOO_MANY_REQUESTS_MESSAGE = 'Demasiadas solicitudes';

const UNKNOWN_IP = 'unknown';
const HEALTH_PATH = '/health';

type RouteRateLimitConfig = {
  windowMs: number;
  limit: number;
  errorCode: Uppercase<string>;
  message: string;
  keyGenerator?: (req: Request) => string;
  skipSuccessfulRequests?: boolean;
  skip?: (req: Request) => boolean;
};

/** Client IP as seen through the configured trusted proxies (see trust proxy in app.ts). */
export function clientIp(req: Request): string {
  return ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? UNKNOWN_IP);
}

export function createRouteRateLimiter({
  windowMs,
  limit,
  errorCode,
  message,
  keyGenerator = clientIp,
  skipSuccessfulRequests = true,
  skip,
}: RouteRateLimitConfig): RateLimitRequestHandler {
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
      next(httpErrors.tooManyRequests(errorCode, message));
    },
  });
}

/** General API limit per IP. /health is excluded: Render probes it and must never get a 429. */
export function createGlobalRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    ...GLOBAL_RATE_LIMIT,
    errorCode: GLOBAL_RATE_LIMIT_ERROR_CODE,
    message: TOO_MANY_REQUESTS_MESSAGE,
    skipSuccessfulRequests: false,
    skip: (req) => req.path === HEALTH_PATH,
  });
}
