import { env } from '../../config/index.js';
import { createLogger } from './create-logger.js';

/** Application logger, configured from environment variables. */
export const logger = createLogger({
  level: env.LOG_LEVEL,
  pretty: env.NODE_ENV === 'development',
});
