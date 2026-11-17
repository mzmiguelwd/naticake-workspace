/**
 * @fileoverview Entry point for the Naticake API.
 * Bootstraps the Express application, injects core dependencies, and manages the
 * Node.js process lifecycle (graceful shutdown and global error handling).
 * @module server
 */

import { createApp } from './app.js';
import { env } from './config/index.js';
import { prisma } from './shared/db/prisma.js';
import { logger } from './shared/logger/index.js';

const LOCAL_VERSION = 'dev';
const SHUTDOWN_TIMEOUT_MS = 30_000;

const app = createApp({
  logger,
  version: env.RENDER_GIT_COMMIT ?? LOCAL_VERSION,
  trustProxyHops: env.TRUST_PROXY_HOPS,
  allowedOrigins: env.ALLOWED_ORIGINS,
});

/**
 * Express 5 passes listen errors (e.g. EADDRINUSE) to this callback instead of throwing,
 * so it must handle them or the process would log "listening" while not listening.
 */
const server = app.listen(env.PORT, (error?: Error) => {
  if (error) {
    logger.fatal({ err: error, port: env.PORT }, 'Failed to start the HTTP server');
    process.exit(1);
  }
  logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, 'Naticake API is listening');
});

let shuttingDown = false;

/** Closes the server and the database, with a fail-safe timeout. Repeated calls do nothing. */
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.info({ signal }, 'Termination signal received, shutting down server gracefully');

  server.close(() => {
    logger.info('HTTP server closed. Disconnecting from database...');
    void prisma.$disconnect().finally(() => {
      logger.info('Database disconnected. Exiting process.');
      process.exit(0);
    });
  });

  // unref() lets the event loop exit if this is the only active timer.
  setTimeout(() => {
    logger.error({ timeoutMs: SHUTDOWN_TIMEOUT_MS }, 'Forcing shutdown after timeout');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Fatal errors: exit so the orchestrator restarts the process in a clean state.
process.on('unhandledRejection', (reason: unknown) => {
  logger.fatal({ err: reason }, 'Unhandled Promise Rejection');
  process.exit(1);
});

process.on('uncaughtException', (err: Error) => {
  logger.fatal({ err }, 'Uncaught Exception');
  process.exit(1);
});
