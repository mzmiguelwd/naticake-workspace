import { MINUTE_MS } from '../../shared/time/time.constants.js';

export const AUTH_EMAIL_MAX_LENGTH = 254;
export const AUTH_PASSWORD_MAX_LENGTH = 128;

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
export const REFRESH_TOKEN_BYTES = 64;

export const TOKEN_ISSUER = 'naticake';
export const TOKEN_AUDIENCE = 'naticake-web';
export const TOKEN_ALGORITHM = 'HS256';

/** How long a user's role and permissions stay cached in memory. */
export const PERMISSION_CACHE_TTL_SECONDS = 60;

/**
 * Two tabs share one refresh cookie, so both can present the same token at once.
 * A token rotated less than this long ago is accepted once more instead of being
 * treated as theft. Trade-off: a stolen token also works inside this
 * window. It is a constant on purpose; it is not worth an environment variable.
 */
export const REFRESH_GRACE_WINDOW_MS = 10_000;

/** Verified when the account does not exist, so unknown and real accounts take similar time. */
export const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,p=4,t=3$v9eCLr6EeYsq7suBSP73TQ$ylHS73YIabyS/w0LtWljxXdMTJRt+0M5y4qqF9VGIdr0';

export const BEARER_PREFIX = 'Bearer ';

/** Failed sign-ins per client IP and username. */
export const LOGIN_RATE_LIMIT = { windowMs: 15 * MINUTE_MS, limit: 5 } as const;
/**
 * Failed sign-ins per username from any IP. Caps guessing even if a caller reaches the API
 * directly and forges X-Forwarded-For to look like many clients.
 */
export const LOGIN_ACCOUNT_RATE_LIMIT = { windowMs: 15 * MINUTE_MS, limit: 20 } as const;
export const REFRESH_RATE_LIMIT = { windowMs: MINUTE_MS, limit: 60 } as const;

export const RATE_LIMIT_ERROR_CODES = {
  login: 'TOO_MANY_LOGIN_ATTEMPTS',
  refresh: 'TOO_MANY_REFRESH_ATTEMPTS',
} as const;

export const REFRESH_COOKIE_NAME = 'refreshToken';
export const REFRESH_COOKIE_PATH = '/api/auth';

export const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];
