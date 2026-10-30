import { pino } from 'pino';
import type { DestinationStream, Logger, LoggerOptions } from 'pino';

import { sanitizeLogValue } from './mask.js';

export interface CreateLoggerOptions {
  level: string;
  /** Human-readable output for development (requires pino-pretty). */
  pretty?: boolean;
  /** Custom destination (used in tests to capture the output). */
  destination?: DestinationStream;
}

export interface CreateLoggerOptions {
  level: string;
  /** Human-readable output for development (requires pino-pretty). */
  pretty?: boolean;
  /** Custom destination (used in tests to capture the output). */
  destination?: DestinationStream;
}

/**
 * Builds a pino logger that redacts credentials and masks phone numbers.
 * Use the shared instance from `./index.js` in application code;
 * use this factory directly only in tests or scripts.
 */
export function createLogger({ level, pretty = false, destination }: CreateLoggerOptions): Logger {
  const options: LoggerOptions = {
    level,
    base: { service: 'naticake-backend' },
    timestamp: pino.stdTimeFunctions.isoTime,
    // Sanitize the final record: Pino has already serialized errors, causes,
    // interpolation and child bindings. This also runs before pretty transport.
    hooks: {
      streamWrite: (line) => {
        try {
          return JSON.stringify(sanitizeLogValue(JSON.parse(line))) + '\n';
        } catch {
          // Never fall back to emitting a record that could contain secrets.
          return JSON.stringify({ level: 50, msg: 'Log record could not be sanitized' }) + '\n';
        }
      },
    },
  };

  if (destination) return pino(options, destination);

  if (pretty) {
    return pino({
      ...options,
      transport: {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname,service' },
      },
    });
  }

  return pino(options);
}
