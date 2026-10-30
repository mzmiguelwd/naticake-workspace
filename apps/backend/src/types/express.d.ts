import type { Logger } from 'pino';

// Adds the fields set by the requestContext middleware (src/shared/http/request-context.ts).
// They are always present only if requestContext is registered before any route or other
// middleware that reads them. It must stay the first middleware in createApp.
declare global {
  namespace Express {
    interface Request {
      /** Unique request identifier (also returned in the X-Request-Id header). */
      id: string;
      /** Child logger that carries this request's requestId. */
      log: Logger;
    }
  }
}

export {};
