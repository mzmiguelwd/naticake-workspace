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

/** Key part used when the body has no usable email, so those requests share one counter. */
const MISSING_EMAIL_KEY = 'invalid-email';

/** The email is read before validation on purpose: this limiter runs ahead of the schema. */
function loginKey(req: Request): string {
  const email =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : MISSING_EMAIL_KEY;

  return `${clientIp(req)}:${email}`;
}

/** Counts only failed attempts, per IP and email. */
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
