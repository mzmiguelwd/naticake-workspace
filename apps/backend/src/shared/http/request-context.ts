import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

// An incoming X-Request-Id is only accepted if it has a safe format.
const SAFE_REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * Assigns a requestId to every request, returns it in the X-Request-Id header,
 * creates req.log (with the requestId on every line) and logs the request when it ends.
 */
export function requestContext(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const incoming = req.header('x-request-id');
    const requestId = incoming && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID();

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
