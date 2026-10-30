import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

/**
 * Assigns a requestId to every request, returns it in the X-Request-Id header,
 * creates req.log (with the requestId on every line) and logs the request when it ends.
 */
export function requestContext(logger: Logger): RequestHandler {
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
      const path = req.originalUrl.split('?')[0];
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
