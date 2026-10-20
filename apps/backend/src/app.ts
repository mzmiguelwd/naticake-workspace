/**
 * @fileoverview Express application factory for the Naticake API.
 * Implements a dependency injection pattern to decouple the HTTP layer
 * from the infrastructure, facilitating testing and modularity.
 * @module app
 */

import express from 'express';
import type { Express } from 'express';
import type { Logger } from 'pino';

import { errorHandler, notFoundHandler } from './shared/errors/error-handler.js';
import { requestContext } from './shared/http/request-context.js';
import { createHealthModule } from './modules/health/health.module.js';
import type { DatabaseCheck } from './modules/health/health.service.js';

/**
 * Core dependencies required to bootstrap the Express application.
 * Injecting these dependencies prevents tight coupling to global singletons
 * and allows for easy mocking during unit testing.
 */
export interface AppDependencies {
  /** Database ping function utilized by the health check endpoint */
  checkDatabase: DatabaseCheck;
  /** Structured logger instance for request tracing and error logging */
  logger: Logger;
  /** Version of the running build (commit SHA), returned by /health */
  version: string;
}

/**
 * Creates and configures the Express application instance.
 * The middleware pipeline is strictly ordered: Context -> Parsing -> Routes -> Errors.
 *
 * @param {AppDependencies} deps - The injected infrastructure dependencies.
 * @returns {Express} The fully configured Express application instance ready to listen.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();

  // Security: Remove the default Express header to avoid exposing the technology stack to potential attackers.
  app.disable('x-powered-by');

  // 1. Context & Tracing
  // Injected first so that all subsequent middleware (including the JSON parser)
  // and route handlers have access to the requestId and context-aware logger.
  app.use(requestContext(deps.logger));

  // 2. Body Parsing
  // Strict 1MB payload limit to mitigate Denial of Service (DoS) attacks via oversized payloads.
  app.use(express.json({ limit: '1mb' }));

  // No CORS on purpose: the browser only talks to its own origin. Vercel (production)
  // and the Vite dev server proxy `/api` to this backend and strip the `/api` prefix,
  // so routes here are mounted without it (e.g. /health, not /api/health).
  // Do not call this API cross-origin.

  // 3. Feature Routes
  app.use('/health', createHealthModule(deps.checkDatabase, deps.version));

  // 4. Fallbacks & Error Handling
  // These middleware must always remain at the very end of the pipeline to catch unmatched routes and thrown errors.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
