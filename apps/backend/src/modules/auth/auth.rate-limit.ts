import type { Request } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';

import {
  clientIp,
  createRouteRateLimiter,
  TOO_MANY_REQUESTS_MESSAGE,
} from '../../shared/http/rate-limit.js';
import { LOGIN_RATE_LIMIT, RATE_LIMIT_ERROR_CODES, REFRESH_RATE_LIMIT } from './auth.constants.js';

/** Message shown to the end user (Spanish). */
const TOO_MANY_LOGIN_ATTEMPTS_MESSAGE = 'Demasiados intentos';

/** Key part used when the body has no usable username, so those requests share one counter. */
const MISSING_USERNAME_KEY = 'invalid-username';

/** The username is read before validation on purpose: this limiter runs ahead of the schema. */
function loginKey(req: Request): string {
  const username =
    typeof req.body?.username === 'string'
      ? req.body.username.trim().toLowerCase()
      : MISSING_USERNAME_KEY;

  return `${clientIp(req)}:${username}`;
}

/** Counts only failed attempts, per IP and username. */
export function createLoginRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    ...LOGIN_RATE_LIMIT,
    errorCode: RATE_LIMIT_ERROR_CODES.login,
    message: TOO_MANY_LOGIN_ATTEMPTS_MESSAGE,
    keyGenerator: loginKey,
  });
}

export function createRefreshRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    ...REFRESH_RATE_LIMIT,
    errorCode: RATE_LIMIT_ERROR_CODES.refresh,
    message: TOO_MANY_REQUESTS_MESSAGE,
    skipSuccessfulRequests: false,
  });
}
