import type { RequestHandler } from 'express';

import { DEFAULT_ALLOWED_ORIGINS } from './auth.constants.js';
import { authErrors } from './auth.errors.js';

/** Returns the normalized origin, or null when the value is not a valid URL. */
function parseOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

/**
 * Rejects requests whose Origin header is not on the allowed list.
 * A malformed Origin (including the literal "null") is rejected, never a 500.
 * A request without Origin is allowed: browsers always send it on cross-site POSTs,
 * and the refresh cookie is SameSite=Strict, so only non-browser clients omit it.
 */
export function createOriginGuard(
  allowedOrigins: string[] = DEFAULT_ALLOWED_ORIGINS,
): RequestHandler {
  const allowed = new Set(
    allowedOrigins.map(parseOrigin).filter((origin): origin is string => origin !== null),
  );

  return (req, _res, next) => {
    const origin = req.headers.origin;
    if (origin === undefined) {
      next();
      return;
    }

    const normalized = parseOrigin(origin);
    next(normalized !== null && allowed.has(normalized) ? undefined : authErrors.forbiddenOrigin());
  };
}
