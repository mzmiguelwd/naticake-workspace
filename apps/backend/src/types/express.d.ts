import type { Logger } from 'pino';
import type { RequestUser } from '../modules/auth/auth.middleware.js';

declare global {
  namespace Express {
    interface Request {
      /** Identificador único de la solicitud (también viaja en X-Request-Id). */
      id: string;
      /** Logger hijo con el requestId de esta solicitud. */
      log: Logger;
      /** Datos del usuario autenticado en la solicitud actual. */
      user?: RequestUser;
    }
  }
}

export {};
