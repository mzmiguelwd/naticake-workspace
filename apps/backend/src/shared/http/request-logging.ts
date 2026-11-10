import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

/** Inspect URL escapes only for logging; never change the URL consumed by Express.
 * Decode bytes tolerantly so malformed escapes cannot bypass masking or throw.
 * Each successful pass shortens the string, including nested escapes such as %252F.
 */
function loggedPath(originalUrl: string): string {
  const rawPath = originalUrl.split('?')[0] ?? '';
  let inspected = rawPath;
  for (;;) {
    const decoded = inspected.replace(/%([0-9a-f]{2})/gi, (_match, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
    if (decoded === inspected) break;
    inspected = decoded;
  }
  const route = /(?:^|\/)test-phones(?=[^a-z0-9_-]|$)/i.exec(inspected);
  if (!route) return rawPath;
  const end = route.index + route[0].length;
  const suffix = inspected.slice(end);
  // Collection paths (including trailing slashes) contain no phone identifier.
  if (!suffix || /^\/+$/.test(suffix)) return rawPath;
  return `${inspected.slice(0, end)}/[REDACTED]`;
}

/**
 * Assigns a requestId to every request, returns it in the X-Request-Id header,
 * creates req.log (with the requestId on every line) and logs the request when it ends.
 * It does not create the AsyncLocalStorage context: that is done by `authenticate`.
 */
export function requestLogging(logger: Logger): RequestHandler {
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
      const isHealthy = path === '/health' && res.statusCode < 400;
      const level =
        res.statusCode >= 500
          ? 'error'
          : res.statusCode >= 400
            ? 'warn'
            : isHealthy
              ? 'debug'
              : 'info';

      req.log[level](
        {
          method: req.method,
          path,
          status: res.statusCode,
          durationMs,
          errorCode: res.locals.errorCode as string | undefined,
        },
        'request completed',
      );
    });

    next();
  };
}
