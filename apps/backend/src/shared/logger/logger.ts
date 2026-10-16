import { pino } from 'pino';
import type { DestinationStream, Logger, LoggerOptions } from 'pino';
import { sanitizeLogValue } from './mask.js';

export interface CreateLoggerOptions {
  level: string;
  /** Formato legible para desarrollo (requiere pino-pretty). */
  pretty?: boolean;
  /** Destino personalizado (se usa en las pruebas para capturar la salida). */
  destination?: DestinationStream;
}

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

export function createLogger({ level, pretty = false, destination }: CreateLoggerOptions): Logger {
  const options: LoggerOptions = {
    level,
    base: { service: 'naticake-api' },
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
