import { env } from '../../../config/index.js';
import { createLogger } from './logger.js';

/** Logger de la aplicación (configurado desde las variables de entorno). */
export const logger = createLogger({
  level: env.LOG_LEVEL,
  pretty: env.NODE_ENV === 'development',
});
