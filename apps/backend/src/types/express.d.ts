import type { Logger } from 'pino';

declare global {
  namespace Express {
    interface Request {
      /** Identificador único de la solicitud (también viaja en X-Request-Id). */
      id: string;
      /** Logger hijo con el requestId de esta solicitud. */
      log: Logger;
    }
  }
}

export {};
