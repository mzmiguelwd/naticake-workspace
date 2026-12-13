import type { Request } from 'express';
import { ipKeyGenerator, rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';

import { httpErrors } from '../errors/app-error.js';
import { COMMON_ERROR_CODES, ERROR_MESSAGES } from '../errors/errors.constants.js';
import { MINUTE_MS } from '../time/time.constants.js';

/**
 * Per client IP. Every device in the shop shares one public IP and Chats refreshes on its own
 * every few seconds, so the cap leaves room for several staff devices at once.
 */
export const GLOBAL_RATE_LIMIT = { windowMs: MINUTE_MS, limit: 300 } as const;
export const GLOBAL_RATE_LIMIT_ERROR_CODE = COMMON_ERROR_CODES.tooManyRequests;

/** Message shown to the end user (Spanish). */
export const TOO_MANY_REQUESTS_MESSAGE = ERROR_MESSAGES.tooManyRequests;

const UNKNOWN_IP = 'unknown';
const HEALTH_PATH = '/health';
// Webhooks (Meta, payment gateway) come from a few provider IPs and have their own limiters.
const WEBHOOKS_PREFIX = '/webhooks/';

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

/**
 * General API limit per IP. /health is excluded: Render probes it and must never get a 429.
 * Webhooks are excluded too: each webhook router applies its own limiter.
 */
/**
 * Per-route budgets for staff endpoints, on top of the global limiter. They keep a stolen or
 * buggy session from hammering an expensive endpoint (Meta calls, the database).
 */
export const STAFF_ROUTE_RATE_LIMITS = {
  /** Chats refresh on their own every few seconds on several devices. */
  inbox: { windowMs: MINUTE_MS, limit: 300 },
  transfers: { windowMs: MINUTE_MS, limit: 120 },
  orderNotices: { windowMs: MINUTE_MS, limit: 30 },
  /** Each sync calls Meta for every product. */
  catalogSync: { windowMs: MINUTE_MS, limit: 5 },
} as const;

/** Counts every request (successful or not) under the standard 429 envelope. */
export function createRequestRateLimiter(budget: {
  windowMs: number;
  limit: number;
}): RateLimitRequestHandler {
  return createRouteRateLimiter({
    ...budget,
    errorCode: GLOBAL_RATE_LIMIT_ERROR_CODE,
    message: TOO_MANY_REQUESTS_MESSAGE,
    skipSuccessfulRequests: false,
  });
}

export function createGlobalRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    ...GLOBAL_RATE_LIMIT,
    errorCode: GLOBAL_RATE_LIMIT_ERROR_CODE,
    message: TOO_MANY_REQUESTS_MESSAGE,
    skipSuccessfulRequests: false,
    skip: (req) => req.path === HEALTH_PATH || req.path.startsWith(WEBHOOKS_PREFIX),
  });
}
