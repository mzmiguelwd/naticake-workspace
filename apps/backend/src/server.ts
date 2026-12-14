/**
 * @fileoverview Entry point for the Naticake API.
 * Builds the app from the validated configuration and owns the process lifecycle:
 * fatal error handling and graceful shutdown.
 * @module server
 */

import type { Server } from 'node:http';
import path from 'node:path';

import { createApp, ROUTE_SEGMENTS } from './app.js';
import {
  appVersion,
  env,
  geminiConfig,
  paymentsConfig,
  pushConfig,
  testPaymentsConfig,
  whatsappCatalogConfig,
  whatsappConfig,
} from './config/index.js';
import { type BotPayments, createBotRuntime, createGeminiProvider } from './modules/bot/index.js';
import { createImageStorage, resolveImageStorageConfig } from './modules/catalog/index.js';
import { kdsStreamHub } from './modules/kds/index.js';
import {
  createOnlinePayments,
  type OrderCustomerNotifier,
} from './modules/online-payments/index.js';
import { createPushNotifications } from './modules/push/index.js';
import { createTransferPayments } from './modules/transfer-payments/index.js';
import { createWhatsAppClient } from './modules/whatsapp/index.js';
import { createWhatsAppCatalog } from './modules/whatsapp-catalog/index.js';
import { prisma } from './shared/db/prisma.js';
import { logger } from './shared/logger/index.js';

// Must stay below the grace period the platform allows between SIGTERM and SIGKILL,
// otherwise the forced-exit log would never be written.
const SHUTDOWN_TIMEOUT_MS = 25_000;

// Must exceed the idle timeout of the proxy in front of the app. Otherwise the proxy may reuse
// a connection that Node already closed and the client receives a sporadic 502.
const KEEP_ALIVE_TIMEOUT_MS = 65_000;
const HEADERS_TIMEOUT_MS = KEEP_ALIVE_TIMEOUT_MS + 1_000;

// Fatal errors: exit so the orchestrator restarts the process in a clean state.
process.on('unhandledRejection', (reason: unknown) => {
  logger.fatal({ err: reason }, 'Unhandled promise rejection');
  process.exit(1);
});

process.on('uncaughtException', (error: Error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  process.exit(1);
});

const whatsappMessenger = whatsappConfig ? createWhatsAppClient(whatsappConfig) : null;
const llmProvider = geminiConfig ? createGeminiProvider(geminiConfig) : null;

// Payments notify customers (and hand chats back) through the bot, and the bot starts payments:
// these callbacks are bound once both exist.
let notifyOrderCustomer: OrderCustomerNotifier = async () => undefined;
let returnToAssistantAfterPayment: (orderId: string) => Promise<void> = async () => undefined;
const onlinePayments = createOnlinePayments(paymentsConfig, {
  notify: (orderId, text) => notifyOrderCustomer(orderId, text),
  logger,
});
// Simulated checkout for test orders only (TEST_PAYMENT_GATEWAY): demos the online payment
// in production without touching real customers, who keep the gateway or bank transfers.
const testPayments = createOnlinePayments(testPaymentsConfig, {
  notify: (orderId, text) => notifyOrderCustomer(orderId, text),
  logger,
  testOrdersOnly: true,
});
const transferPayments = createTransferPayments({
  // Proofs stay in WhatsApp: staff open them through the API, nothing is stored here.
  downloadMedia: whatsappMessenger ? (mediaId) => whatsappMessenger.downloadMedia(mediaId) : null,
  notify: (orderId, text) => notifyOrderCustomer(orderId, text),
  onFullyPaid: (orderId) => returnToAssistantAfterPayment(orderId),
  logger,
});

// Test orders use the simulated checkout when it is on. Otherwise, with a gateway every
// WhatsApp order gets a link (no transfers in the bot, by the Admin's choice); without one, the
// bank transfer instructions from Ajustes, if she wrote them.
const botPayments: BotPayments = {
  async startForOrder(order) {
    const linkPayments = order.isTest && testPayments ? testPayments : onlinePayments;
    if (linkPayments) {
      const link = await linkPayments.service.createForOrder(order.id);
      return { kind: 'link', paymentUrl: link.paymentUrl, expiresAt: link.expiresAt };
    }
    const transfer = await transferPayments.service.startForOrder(order);
    return transfer
      ? { kind: 'transfer', instructions: transfer.instructions, dueAt: transfer.dueAt }
      : null;
  },
};

const whatsappCatalog = createWhatsAppCatalog(
  whatsappCatalogConfig ? { ...whatsappCatalogConfig, logger } : null,
);
const unbindCatalogSync = whatsappCatalog?.bindCatalogEvents() ?? (() => undefined);
if (whatsappCatalog) {
  logger.info({ catalogId: whatsappCatalog.catalogId }, 'WhatsApp catalog sync enabled');
}

// Staff notifications outside the app (a proof to verify). Off without the VAPID keys.
const pushNotifications = createPushNotifications({ vapid: pushConfig, logger });
if (!pushConfig) logger.info('Push notifications disabled (no VAPID keys)');

const botRuntime = createBotRuntime({
  messenger: whatsappMessenger,
  llm: llmProvider,
  payments: botPayments,
  // Proofs are always accepted: staff can review a transfer even when links are active.
  proofs: transferPayments.service,
  staffAlerts: pushNotifications.alerts,
  catalogId: whatsappCatalog?.catalogId ?? null,
  privacyPolicyUrl: env.PRIVACY_POLICY_URL ?? null,
  logger,
});
notifyOrderCustomer = botRuntime.notifyOrderCustomer;
returnToAssistantAfterPayment = (orderId) => botRuntime.returnToAssistantAfterPayment(orderId);
// One job expires every overdue link, whichever checkout created it.
const stopPaymentExpiration =
  (onlinePayments ?? testPayments)?.startExpirationJob() ?? (() => undefined);
const stopTransferDueJob = transferPayments.startDueJob();

if (onlinePayments) {
  logger.info({ gateway: onlinePayments.service.gatewayName }, 'Online payments enabled');
} else {
  logger.warn('No payment gateway configured: WhatsApp orders are paid by bank transfer');
}
if (testPayments) {
  logger.info('Simulated checkout enabled for test orders only');
}

if (!whatsappConfig) {
  logger.warn('WhatsApp credentials not configured: the bot is disabled');
} else if (!geminiConfig) {
  logger.warn('GEMINI_API_KEY not configured: the bot answers a fixed greeting');
}

const imageStorage = createImageStorage(resolveImageStorageConfig(env));

const app = createApp({
  logger,
  imageStorage,
  // Served even with the Supabase driver, so images saved locally before keep working.
  localImageDirectory: path.resolve(process.cwd(), env.IMAGE_STORAGE_LOCAL_DIR),
  version: appVersion,
  trustProxyHops: env.TRUST_PROXY_HOPS,
  allowedOrigins: env.ALLOWED_ORIGINS,
  whatsapp: { config: whatsappConfig, onInbound: botRuntime.handleInbound },
  webhookRouters: [...(onlinePayments?.routers ?? []), ...(testPayments?.routers ?? [])],
  extraRouters: [
    ...(whatsappCatalog
      ? [{ path: ROUTE_SEGMENTS.whatsappCatalog, router: whatsappCatalog.router }]
      : []),
    ...(botRuntime.orderNoticeRouter
      ? [{ path: ROUTE_SEGMENTS.orderNotices, router: botRuntime.orderNoticeRouter }]
      : []),
    ...(botRuntime.inboxRouter
      ? [{ path: ROUTE_SEGMENTS.chats, router: botRuntime.inboxRouter }]
      : []),
    { path: ROUTE_SEGMENTS.transferPayments, router: transferPayments.router },
    { path: ROUTE_SEGMENTS.push, router: pushNotifications.router },
  ],
});

// Express 5 passes listen errors (e.g. EADDRINUSE) to this callback instead of throwing.
const server = app.listen(env.PORT, (error?: Error) => {
  if (error) {
    logger.fatal({ err: error, port: env.PORT }, 'Failed to start the HTTP server');
    process.exit(1);
  }
  logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, 'Naticake API is listening');
});

server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
server.headersTimeout = HEADERS_TIMEOUT_MS;

function closeServer(httpServer: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    httpServer.close((error) => (error ? reject(error) : resolve()));
  });
}

let isShuttingDown = false;

/** Stops accepting connections, drains the server, closes the database and exits. Idempotent. */
async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info({ signal }, 'Shutdown signal received');

  // unref() lets the process exit on its own if this is the only pending timer.
  setTimeout(() => {
    logger.error({ timeoutMs: SHUTDOWN_TIMEOUT_MS }, 'Graceful shutdown timed out, forcing exit');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();

  try {
    kdsStreamHub.closeAll();
    botRuntime.stop();
    stopPaymentExpiration();
    stopTransferDueJob();
    unbindCatalogSync();
    await closeServer(server);
    await prisma.$disconnect();
    logger.info('Shutdown complete');
    process.exit(0);
  } catch (error) {
    logger.error({ err: error }, 'Error during shutdown');
    process.exit(1);
  }
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
