import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

// Solo se acepta un X-Request-Id entrante si tiene un formato seguro.
const SAFE_REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * Asigna un requestId a cada solicitud, lo devuelve en la cabecera X-Request-Id,
 * crea req.log (con el requestId en cada línea) y registra la solicitud al terminar.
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
      // Se omite la query string: puede contener tickets o tokens.
      const path = req.originalUrl.split('?')[0];
      const isHealthy = path === '/health' && res.statusCode < 400;
      const level =
        res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : isHealthy ? 'debug' : 'info';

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
