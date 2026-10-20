/**
 * @fileoverview Entry point for the Naticake API.
 * Bootstraps the Express application, injects core dependencies, and manages the
 * Node.js process lifecycle (graceful shutdown and global error handling).
 * @module server
 */

import { env } from './config/index.js';
import { createApp } from './app.js';
import { prisma } from './shared/db/prisma.js';
import { pingDatabase } from './modules/health/health.repository.js';
import { logger } from './shared/logger/index.js';

/**
 * Initialize the Express application factory by injecting infrastructure dependencies.
 * - checkDatabase: pings PostgreSQL to validate the connection health.
 * - logger: Pino instance for structured logging across the app.
 * - version: commit SHA of the running build (or "dev" locally).
 */
const app = createApp({
  checkDatabase: pingDatabase,
  logger,
  version: env.RENDER_GIT_COMMIT ?? 'dev',
});

/**
 * Start the HTTP server binding to the configured port.
 */
const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, 'Naticake API is listening');
});

/**
 * Gracefully shuts down the server, closing active connections before exiting.
 * Includes a fail-safe timeout to force exit if processes hang.
 *
 * @param {string} signal - The termination signal received (e.g., 'SIGTERM', 'SIGINT').
 */
function shutdown(signal: string): void {
  logger.info({ signal }, 'Termination signal received, shutting down server gracefully');

  // Stop accepting new HTTP requests.
  server.close(() => {
    logger.info('HTTP server closed. Disconnecting from database...');

    // Ensure database connections are drained safely.
    void prisma.$disconnect().finally(() => {
      logger.info('Database disconnected. Exiting process.');
      process.exit(0);
    });
  });

  // Fail-safe: Force shutdown if graceful exit takes longer than 30 seconds.
  // unref() allows the event loop to exit if this is the only active timer.
  setTimeout(() => {
    logger.error('Forcing shutdown after 30 seconds timeout');
    process.exit(1);
  }, 30_000).unref();
}

// Attach listeners for standard termination signals (e.g., from Render, Docker, or Kubernetes).
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

/**
 * Global error handlers for uncaught exceptions and unhandled promise rejections.
 * These catch fatal errors and prevent the Node.js process from continuing in an unstable state,
 * forcing a restart by the orchestrator.
 */
process.on('unhandledRejection', (reason: unknown) => {
  logger.fatal({ err: reason }, 'Unhandled Promise Rejection');
  process.exit(1);
});

process.on('uncaughtException', (err: Error) => {
  logger.fatal({ err }, 'Uncaught Exception');
  process.exit(1);
});
