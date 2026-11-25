import type { Logger } from 'pino';

import type { RequestUser } from '../modules/auth/index.js';

// Adds the fields set by the requestLogging middleware (src/shared/http/request-logging.ts).
// They are always present only if requestLogging is registered before any route or other
// middleware that reads them. It must stay the first middleware in createApp.
declare global {
  namespace Express {
    interface Request {
      /** Unique request identifier (also returned in the X-Request-Id header). */
      id: string;
      /** Child logger that carries this request's requestId. */
      log: Logger;
      /** Authenticated user of the current request. */
      user?: RequestUser;
    }
  }
}

export {};
