import type { Router } from 'express';
import type { Logger } from 'pino';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { settingsService } from '../settings/index.js';
import { DUE_JOB_INTERVAL_MS } from './transfer-payments.constants.js';
import { transferOrdersPort } from './transfer-payments.orders-port.js';
import { transferPaymentsRepository } from './transfer-payments.repository.js';
import { createTransferPaymentsRouter } from './transfer-payments.routes.js';
import {
  createTransferPaymentsService,
  type TransferPaymentsService,
} from './transfer-payments.service.js';
import type {
  TransferCustomerNotifier,
  WhatsAppMediaDownloader,
} from './transfer-payments.types.js';

export interface TransferPaymentsRuntime {
  service: TransferPaymentsService;
  /** Review API used from Chats, mounted by server.ts at /transfer-payments. */
  router: Router;
  /** Starts the every-minute reminders and expirations. Returns a stop function. */
  startDueJob(): () => void;
}

/** Composition root of bank transfer payments (WhatsApp orders while no gateway is active). */
export function createTransferPayments({
  downloadMedia,
  notify,
  onFullyPaid,
  logger,
}: {
  /** Opens proofs from WhatsApp on demand (null when WhatsApp is not configured). */
  downloadMedia: WhatsAppMediaDownloader;
  notify: TransferCustomerNotifier;
  /** After a full payment confirmed from the chat (the bot takes the conversation back). */
  onFullyPaid: (orderId: string) => Promise<void>;
  logger: Logger;
}): TransferPaymentsRuntime {
  const transferLogger = logger.child({ component: 'transfer-payments' });
  const service = createTransferPaymentsService({
    repository: transferPaymentsRepository,
    orders: transferOrdersPort,
    downloadMedia,
    notify,
    onFullyPaid,
    getSettings: () => settingsService.getSettings(),
    logger: transferLogger,
  });

  return {
    service,
    router: createTransferPaymentsRouter(service, {
      authenticate,
      requireVerify: requirePermission(PERMISSIONS.transfersVerify),
    }),
    startDueJob() {
      const timer = setInterval(() => {
        service.runDueJob().catch((error: unknown) => {
          transferLogger.error({ err: error }, 'Transfer payments due job failed');
        });
      }, DUE_JOB_INTERVAL_MS);
      timer.unref();
      return () => clearInterval(timer);
    },
  };
}
