import type { Logger } from 'pino';
import type { RequestUser } from '../modules/auth/auth.middleware.js';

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
      /** Datos del usuario autenticado en la solicitud actual. */
      user?: RequestUser;
    }
  }
}

export {};
