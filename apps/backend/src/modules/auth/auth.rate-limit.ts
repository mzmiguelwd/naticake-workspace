import type { Request, RequestHandler } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';

import {
  clientIp,
  createRouteRateLimiter,
  TOO_MANY_REQUESTS_MESSAGE,
} from '../../shared/http/rate-limit.js';
import {
  LOGIN_ACCOUNT_RATE_LIMIT,
  LOGIN_RATE_LIMIT,
  RATE_LIMIT_ERROR_CODES,
  REFRESH_RATE_LIMIT,
} from './auth.constants.js';

/** Message shown to the end user (Spanish). */
const TOO_MANY_LOGIN_ATTEMPTS_MESSAGE = 'Demasiados intentos';

/** Key part used when the body has no usable username, so those requests share one counter. */
const MISSING_USERNAME_KEY = 'invalid-username';

/** The username is read before validation on purpose: these limiters run ahead of the schema. */
function usernameOf(req: Request): string {
  return typeof req.body?.username === 'string'
    ? req.body.username.trim().toLowerCase()
    : MISSING_USERNAME_KEY;
}

/**
 * Counts only failed attempts, twice: per IP and username (a person mistyping their password)
 * and per username from any IP (guessing spread over many real or forged addresses).
 */
export function createLoginRateLimiter(): RequestHandler {
  const perClient = createRouteRateLimiter({
    ...LOGIN_RATE_LIMIT,
    errorCode: RATE_LIMIT_ERROR_CODES.login,
    message: TOO_MANY_LOGIN_ATTEMPTS_MESSAGE,
    keyGenerator: (req) => `${clientIp(req)}:${usernameOf(req)}`,
  });
  const perAccount = createRouteRateLimiter({
    ...LOGIN_ACCOUNT_RATE_LIMIT,
    errorCode: RATE_LIMIT_ERROR_CODES.login,
    message: TOO_MANY_LOGIN_ATTEMPTS_MESSAGE,
    keyGenerator: (req) => `account:${usernameOf(req)}`,
  });

  return (req, res, next) => {
    void perClient(req, res, (error?: unknown) => {
      if (error) {
        next(error);
        return;
      }
      void perAccount(req, res, next);
    });
  };
}

export function createRefreshRateLimiter(): RateLimitRequestHandler {
  return createRouteRateLimiter({
    ...REFRESH_RATE_LIMIT,
    errorCode: RATE_LIMIT_ERROR_CODES.refresh,
    message: TOO_MANY_REQUESTS_MESSAGE,
    skipSuccessfulRequests: false,
  });
}
