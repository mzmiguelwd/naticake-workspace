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

// Fields whose value is replaced by "[REDACTED]" in every log line.
// Limitation: "*." covers a single nesting level only. Never log whole request,
// user or customer objects; pick the fields you need.
const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'headers.authorization',
  'headers.cookie',
  'password',
  'passwordHash',
  'token',
  'refreshToken',
  'accessToken',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.refreshToken',
  '*.accessToken',
];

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
    redact: { paths: REDACT_PATHS, censor: '[REDACTED]' },
    formatters: {
      log: (object) => sanitizeLogValue(object) as Record<string, unknown>,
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
