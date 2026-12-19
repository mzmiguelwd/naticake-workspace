/**
 * @fileoverview Express application factory for the Naticake API.
 * Receives the dependencies that tests need to replace (logger, health check, directories)
 * and wires the middleware pipeline and the feature modules.
 * @module app
 */

import cookieParser from 'cookie-parser';
import express, { type Express, type Router } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';

import { createAuthModule } from './modules/auth/index.js';
import {
  createCatalogModule,
  type ImageStorage,
  isProductMutation,
} from './modules/catalog/index.js';
import { createCombosModule } from './modules/combos/index.js';
import { createCustomersModule } from './modules/customers/index.js';
import { createEventsModule } from './modules/events/index.js';
import { createHealthModule, type DatabaseCheck } from './modules/health/index.js';
import { createKdsModule } from './modules/kds/index.js';
import { createOrdersModule } from './modules/orders/index.js';
import { createReportsModule } from './modules/reports/index.js';
import { createSettingsModule, isPageSettingsMutation } from './modules/settings/index.js';
import { createStorefrontModule } from './modules/storefront/index.js';
import {
  createTestPhonesModule,
  type TestPhonesModuleOptions,
} from './modules/test-phones/index.js';
import { createUsersModule } from './modules/users/index.js';
import {
  createWhatsAppModule,
  type InboundHandler,
  type WhatsAppWebhookConfig,
} from './modules/whatsapp/index.js';
import { errorHandler, notFoundHandler } from './shared/errors/error-handler.js';
import { DEFAULT_JSON_BODY_LIMIT, PRODUCT_JSON_BODY_LIMIT } from './shared/http/body-limits.js';
import { createGlobalRateLimiter } from './shared/http/rate-limit.js';
import { requestLogging } from './shared/http/request-logging.js';

// First path segment of each module. Defined once so the mounts and the phone masking
// in access logs cannot drift apart when a route is renamed.
/** First path segment of every API router, in one place (server.ts mounts the optional ones). */
export const ROUTE_SEGMENTS = {
  health: 'health',
  auth: 'auth',
  users: 'users',
  testPhones: 'test-phones',
  customers: 'customers',
  orders: 'orders',
  events: 'events',
  kds: 'kds',
  reports: 'reports',
  combos: 'combos',
  settings: 'settings',
  storefront: 'storefront',
  webhooks: 'webhooks',
  // Optional routers: server.ts mounts them through extraRouters when configured.
  whatsappCatalog: 'whatsapp-catalog',
  orderNotices: 'order-notices',
  chats: 'chats',
  transferPayments: 'transfer-payments',
  push: 'push',
} as const;

const WEBHOOK_PREFIX = `/${ROUTE_SEGMENTS.webhooks}/`;

// Routes whose next path segment is a phone number: it is masked in access logs.
const PHONE_ROUTES = [ROUTE_SEGMENTS.testPhones, ROUTE_SEGMENTS.customers] as const;

const defaultJsonParser = express.json({ limit: DEFAULT_JSON_BODY_LIMIT });
const productJsonParser = express.json({ limit: PRODUCT_JSON_BODY_LIMIT });

export interface AppDependencies {
  testPhones?: TestPhonesModuleOptions;
  /** Database ping used by GET /health. Defaults to a real ping; tests inject a fake. */
  checkDatabase?: DatabaseCheck;
  logger: Logger;
  /** Version of the running build (commit SHA), reported by GET /health. */
  version: string;
  /** Number of reverse-proxy hops whose X-Forwarded-* headers Express may trust. */
  trustProxyHops?: number;
  /** Browser origins allowed to call cookie routes such as POST /auth/refresh. */
  allowedOrigins?: string[];
  /** Where product, event and public page images are saved. Without it uploads fail (tests). */
  imageStorage?: ImageStorage;
  /** Directory served at /uploads for the local image driver. */
  localImageDirectory?: string;
  /** Optional feature routers built from configuration (e.g. WhatsApp catalog sync). */
  extraRouters?: { path: string; router: Router }[];
  /** Extra webhook routers (payment gateway), mounted at /webhooks/<path>. */
  webhookRouters?: { path: string; router: Router }[];
  /** WhatsApp webhook. Without it (or with config null) the webhook answers 503. */
  whatsapp?: { config: WhatsAppWebhookConfig | null; onInbound: InboundHandler };
}

/**
 * Creates and configures the Express application.
 * Middleware order matters: logging, security headers, rate limiting, body parsing,
 * routes, and finally the 404 and error handlers.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();

  // Trust only the configured number of reverse-proxy hops. Never use `true`, which trusts
  // every caller and lets a spoofed X-Forwarded-For bypass login throttling.
  app.set('trust proxy', deps.trustProxyHops ?? 0);
  app.disable('x-powered-by');

  // First, so every later middleware and handler has req.id and req.log.
  app.use(requestLogging(deps.logger, PHONE_ROUTES));

  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], frameAncestors: ["'self'"] } },
    }),
  );

  // Runs before body parsing on purpose: it only needs the IP. Limiters that read the body
  // (login) are mounted inside their routers, after the JSON parser.
  app.use(createGlobalRateLimiter());

  // Product mutations and the public page settings carry photos: a larger body than the rest.
  app.use((req, res, next) => {
    // Webhooks verify a signature over the raw bytes: their routers read the body themselves.
    if (req.path.startsWith(WEBHOOK_PREFIX)) {
      next();
      return;
    }
    const carriesImages =
      isProductMutation(req.method, req.path) || isPageSettingsMutation(req.method, req.path);
    const parser = carriesImages ? productJsonParser : defaultJsonParser;
    parser(req, res, next);
  });
  app.use(cookieParser());

  // No CORS on purpose: the browser only talks to its own origin. Vercel (production) and the
  // Vite dev server proxy `/api` to this backend and strip the prefix, so routes are mounted
  // without it (/health, not /api/health). Do not call this API cross-origin.
  app.use(
    `/${ROUTE_SEGMENTS.health}`,
    createHealthModule({ version: deps.version, checkDatabase: deps.checkDatabase }),
  );
  app.use(
    `/${ROUTE_SEGMENTS.auth}`,
    createAuthModule({ allowedOrigins: deps.allowedOrigins, logger: deps.logger }),
  );
  app.use(`/${ROUTE_SEGMENTS.users}`, createUsersModule());
  // Mounted at the root: the catalog router declares its own paths.
  app.use(
    createCatalogModule({
      imageStorage: deps.imageStorage,
      localImageDirectory: deps.localImageDirectory,
    }),
  );
  app.use(`/${ROUTE_SEGMENTS.testPhones}`, createTestPhonesModule(deps.testPhones));
  app.use(`/${ROUTE_SEGMENTS.customers}`, createCustomersModule());
  app.use(`/${ROUTE_SEGMENTS.orders}`, createOrdersModule());
  app.use(`/${ROUTE_SEGMENTS.events}`, createEventsModule({ imageStorage: deps.imageStorage }));
  app.use(`/${ROUTE_SEGMENTS.combos}`, createCombosModule());
  app.use(`/${ROUTE_SEGMENTS.kds}`, createKdsModule({ logger: deps.logger }));
  app.use(`/${ROUTE_SEGMENTS.reports}`, createReportsModule());
  app.use(`/${ROUTE_SEGMENTS.settings}`, createSettingsModule({ imageStorage: deps.imageStorage }));
  // Public: the menu on the web app's home page.
  app.use(`/${ROUTE_SEGMENTS.storefront}`, createStorefrontModule());
  app.use(
    `${WEBHOOK_PREFIX}whatsapp`,
    createWhatsAppModule({
      config: deps.whatsapp?.config ?? null,
      onInbound: deps.whatsapp?.onInbound ?? (async () => undefined),
      logger: deps.logger,
    }),
  );
  for (const extra of deps.extraRouters ?? []) {
    app.use(`/${extra.path}`, extra.router);
  }
  for (const webhook of deps.webhookRouters ?? []) {
    app.use(`${WEBHOOK_PREFIX}${webhook.path}`, webhook.router);
  }

  // Always last.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
