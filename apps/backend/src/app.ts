import { createOrdersModule, type OrdersModuleOptions } from './modules/orders/orders.module.js';
/**
 * @fileoverview Express application factory for the Naticake API.
 * Implements a dependency injection pattern to decouple the HTTP layer
 * from the infrastructure, facilitating testing and modularity.
 * @module app
 */

import express from 'express';
import {
  createTestPhonesModule,
  type TestPhonesModuleOptions,
} from './modules/test-phones/test-phones.module.js';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { createGlobalRateLimiter } from './modules/auth/auth.rate-limit.js';
import { getLocalImageDirectory } from './modules/catalog/catalog.storage.js';
import type { Express } from 'express';
import type { Logger } from 'pino';

import { errorHandler, notFoundHandler } from './shared/errors/error-handler.js';
import { requestContext } from './shared/http/request-context.js';
import { createHealthModule } from './modules/health/health.module.js';
import { createCatalogModule } from './modules/catalog/catalog.module.js';
import type { DatabaseCheck } from './modules/health/health.service.js';
import { createAuthModule } from './modules/auth/auth.module.js';
import { createUsersModule } from './modules/users/users.module.js';

/**
 * Core dependencies required to bootstrap the Express application.
 * Injecting these dependencies prevents tight coupling to global singletons
 * and allows for easy mocking during unit testing.
 */
export interface AppDependencies {
  testPhones?: TestPhonesModuleOptions;
  orders?: OrdersModuleOptions;
  /** Database ping function utilized by the health check endpoint */
  checkDatabase: DatabaseCheck;
  /** Structured logger instance for request tracing and error logging */
  logger: Logger;
  /** Version of the running build (commit SHA), returned by /health */
  version: string;
  /** Number of reverse-proxy hops whose X-Forwarded-* headers Express may trust. */
  trustProxyHops?: number;
  /** Browser origins allowed to call cookie routes such as POST /auth/refresh. */
  allowedOrigins?: string[];
  /** Override local image directory for tests and nonstandard deployments. */
  localImageDirectory?: string;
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

  // Trust only the configured number of reverse-proxy hops. Never use `true`, which trusts
  // every caller and allows spoofed X-Forwarded-For values to bypass login throttling.
  app.set('trust proxy', deps.trustProxyHops ?? 0);

  // Security: Remove the default Express header to avoid exposing the technology stack to potential attackers.
  app.disable('x-powered-by');

  // 1. Context & Tracing
  // Injected first so that all subsequent middleware (including the JSON parser)
  // and route handlers have access to the requestId and context-aware logger.
  app.use(requestContext(deps.logger));

  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], frameAncestors: ["'self'"] } },
    }),
  );

  // The global limiter runs before body parsing on purpose: it only needs the IP. Route limiters
  // that read the body (login) are mounted inside their routers, after express.json.
  app.use(createGlobalRateLimiter());

  // 2. Body Parsing
  // Product mutations accept base64 images up to 2 MB (about 2.7 MB in JSON).
  app.use((req, res, next) => {
    const isProductMutation =
      (req.method === 'POST' || req.method === 'PUT') &&
      /^\/(?:catalog\/)?products(?:\/[^/]*)?$/.test(req.path);
    express.json({ limit: isProductMutation ? '5mb' : '1mb' })(req, res, next);
  });
  app.use(cookieParser());
  app.use(
    '/uploads',
    express.static(deps.localImageDirectory ?? getLocalImageDirectory(), {
      dotfiles: 'deny',
      immutable: true,
      index: false,
      maxAge: '1y',
    }),
  );

  // No CORS on purpose: the browser only talks to its own origin. Vercel (production)
  // and the Vite dev server proxy `/api` to this backend and strip the `/api` prefix,
  // so routes here are mounted without it (e.g. /health, not /api/health).
  // Do not call this API cross-origin.

  // 3. Feature Routes
  app.use('/health', createHealthModule(deps.checkDatabase, deps.version));
  app.use('/auth', createAuthModule({ allowedOrigins: deps.allowedOrigins, logger: deps.logger }));
  app.use('/users', createUsersModule());
  app.use(createCatalogModule());

  app.use('/orders', createOrdersModule(deps.orders, deps.logger));

  app.use('/test-phones', createTestPhonesModule(deps.testPhones));

  // 4. Fallbacks & Error Handling
  // These middleware must always remain at the very end of the pipeline to catch unmatched routes and thrown errors.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
