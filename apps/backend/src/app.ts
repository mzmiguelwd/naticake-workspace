/**
 * @fileoverview Express application factory for the Naticake API.
 * Implements a dependency injection pattern to decouple the HTTP layer
 * from the infrastructure, facilitating testing and modularity.
 * @module app
 */

import cookieParser from 'cookie-parser';
import express from 'express';
import type { Express } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';

import { createAuthModule } from './modules/auth/index.js';
import { createCatalogModule } from './modules/catalog/catalog.module.js';
import { getLocalImageDirectory } from './modules/catalog/catalog.storage.js';
import { createHealthModule, type DatabaseCheck } from './modules/health/index.js';
import {
  createTestPhonesModule,
  type TestPhonesModuleOptions,
} from './modules/test-phones/test-phones.module.js';
import { createUsersModule } from './modules/users/users.module.js';
import { errorHandler, notFoundHandler } from './shared/errors/error-handler.js';
import { DEFAULT_JSON_BODY_LIMIT, PRODUCT_JSON_BODY_LIMIT } from './shared/http/body-limits.js';
import { createGlobalRateLimiter } from './shared/http/rate-limit.js';
import { requestLogging } from './shared/http/request-logging.js';

// TODO(catalog review): these three belong to the catalog module.
const PRODUCT_MUTATION_PATH = /^\/(?:catalog\/)?products(?:\/[^/]*)?$/;
const UPLOADS_ROUTE = '/uploads';
const UPLOADS_MAX_AGE = '1y';

/**
 * Core dependencies required to bootstrap the Express application.
 * Injecting these dependencies prevents tight coupling to global singletons
 * and allows for easy mocking during unit testing.
 */
export interface AppDependencies {
  testPhones?: TestPhonesModuleOptions;
  /** Database ping used by GET /health. Defaults to a real ping; tests inject a fake. */
  checkDatabase?: DatabaseCheck;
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

function isProductMutation(method: string, path: string): boolean {
  return (method === 'POST' || method === 'PUT') && PRODUCT_MUTATION_PATH.test(path);
}

/**
 * Creates and configures the Express application instance.
 * The middleware pipeline is strictly ordered: Logging -> Security -> Parsing -> Routes -> Errors.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();

  // Trust only the configured number of reverse-proxy hops. Never use `true`, which trusts
  // every caller and allows spoofed X-Forwarded-For values to bypass login throttling.
  app.set('trust proxy', deps.trustProxyHops ?? 0);

  // Do not expose the technology stack.
  app.disable('x-powered-by');

  // 1. Tracing: first, so every later middleware and handler has req.id and req.log.
  app.use(requestLogging(deps.logger));

  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], frameAncestors: ["'self'"] } },
    }),
  );

  // The global limiter runs before body parsing on purpose: it only needs the IP. Route limiters
  // that read the body (login) are mounted inside their routers, after express.json.
  app.use(createGlobalRateLimiter());

  // 2. Body parsing and static files
  app.use((req, res, next) => {
    const limit = isProductMutation(req.method, req.path)
      ? PRODUCT_JSON_BODY_LIMIT
      : DEFAULT_JSON_BODY_LIMIT;
    express.json({ limit })(req, res, next);
  });
  app.use(cookieParser());
  app.use(
    UPLOADS_ROUTE,
    express.static(deps.localImageDirectory ?? getLocalImageDirectory(), {
      dotfiles: 'deny',
      immutable: true,
      index: false,
      maxAge: UPLOADS_MAX_AGE,
    }),
  );

  // No CORS on purpose: the browser only talks to its own origin. Vercel (production)
  // and the Vite dev server proxy `/api` to this backend and strip the `/api` prefix,
  // so routes here are mounted without it (e.g. /health, not /api/health).
  // Do not call this API cross-origin.

  // 3. Feature routes
  app.use(
    '/health',
    createHealthModule({ version: deps.version, checkDatabase: deps.checkDatabase }),
  );
  app.use('/auth', createAuthModule({ allowedOrigins: deps.allowedOrigins, logger: deps.logger }));
  app.use('/users', createUsersModule());
  app.use(createCatalogModule());
  app.use('/test-phones', createTestPhonesModule(deps.testPhones));

  // 4. Fallbacks and errors: always last.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
