import { randomUUID } from 'node:crypto';

import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

/**
 * Builds the function that turns a URL into the path that is safe to log.
 * Inspect URL escapes only for logging; never change the URL consumed by Express.
 * Decode bytes tolerantly so malformed escapes cannot bypass masking or throw.
 * Each successful pass shortens the string, including nested escapes such as %252F.
 */
function createPathRedactor(redactedRoutes: readonly string[]): (originalUrl: string) => string {
  const routePattern =
    redactedRoutes.length === 0
      ? null
      : new RegExp(
          `(?:^|/)(?:${redactedRoutes.map(escapeRegExp).join('|')})(?=[^a-z0-9_-]|$)`,
          'i',
        );

  return (originalUrl) => {
    const rawPath = originalUrl.split('?')[0] ?? '';
    if (!routePattern) return rawPath;

    let inspected = rawPath;
    for (;;) {
      const decoded = inspected.replace(/%([0-9a-f]{2})/gi, (_match, hex: string) =>
        String.fromCodePoint(Number.parseInt(hex, 16)),
      );
      if (decoded === inspected) break;
      inspected = decoded;
    }
    const route = routePattern.exec(inspected);
    if (!route) return rawPath;
    const end = route.index + route[0].length;
    const suffix = inspected.slice(end);
    // Collection paths (including trailing slashes) contain no phone identifier.
    if (!suffix || /^\/+$/.test(suffix)) return rawPath;
    return `${inspected.slice(0, end)}/[REDACTED]`;
  };
}

type RequestLogLevel = 'error' | 'warn' | 'debug' | 'info';

function resolveLogLevel(statusCode: number, path: string): RequestLogLevel {
  if (statusCode >= 500) return 'error';
  if (statusCode >= 400) return 'warn';
  return path === '/health' ? 'debug' : 'info';
}

/**
 * How many addresses X-Forwarded-For carries (never the addresses themselves). Read from the
 * logs once in production to set TRUST_PROXY_HOPS: Vercel writes the client, Render appends.
 */
export function forwardedHops(header: string | undefined): number | undefined {
  if (!header) return undefined;
  return header.split(',').filter((entry) => entry.trim() !== '').length;
}

/**
 * Assigns a requestId to every request, returns it in the X-Request-Id header,
 * creates req.log (with the requestId on every line) and logs the request when it ends.
 * It does not create the AsyncLocalStorage context: that is done by `authenticate`.
 */
export function requestLogging(logger: Logger, redactedRoutes: readonly string[]): RequestHandler {
  const loggedPath = createPathRedactor(redactedRoutes);

  return (req, res, next) => {
    // Client-supplied identifiers are untrusted and are never reused.
    const requestId = randomUUID();

    req.id = requestId;
    req.log = logger.child({ requestId });
    res.setHeader('X-Request-Id', requestId);

    const startedAt = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs = Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6);
      // The query string is dropped on purpose: it may contain tickets or tokens.
      const path = loggedPath(req.originalUrl);
      const level = resolveLogLevel(res.statusCode, path);

      req.log[level](
        {
          method: req.method,
          path,
          status: res.statusCode,
          durationMs,
          errorCode: res.locals.errorCode as string | undefined,
          forwardedHops: forwardedHops(req.get('x-forwarded-for')),
        },
        'request completed',
      );
    });

    next();
  };
}
