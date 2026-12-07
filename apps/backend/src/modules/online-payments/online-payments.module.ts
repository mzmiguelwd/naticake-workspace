import type { Router } from 'express';
import type { Logger } from 'pino';

import { AppError } from '../../shared/errors/app-error.js';
import { orderEvents, recordOrderPayments, transitionOrder } from '../orders/index.js';
import { ORDER_EVENTS } from '../orders/orders.constants.js';
import { ORDERS_ERROR_CODES } from '../orders/orders.errors.js';
import { settingsService } from '../settings/index.js';
import { createFakeGateway, type FakeGateway } from './fake.gateway.js';
import { onlinePaymentsRepository } from './online-payments.repository.js';
import { createFakeCheckoutRouter, createWompiWebhookRouter } from './online-payments.routes.js';
import {
  createOnlinePaymentsService,
  type OnlinePaymentsService,
  type OrdersPort,
} from './online-payments.service.js';
import type { OrderCustomerNotifier, PaymentGateway } from './online-payments.types.js';
import { createWompiGateway } from './wompi.gateway.js';

const EXPIRATION_INTERVAL_MS = 60_000;

export type OnlinePaymentsConfig =
  | { kind: 'wompi'; privateKey: string; eventsSecret: string; apiUrl?: string }
  | { kind: 'fake'; publicBaseUrl: string };

export interface OnlinePaymentsRuntime {
  service: OnlinePaymentsService;
  /** Mounted by app.ts under /webhooks. */
  routers: { path: string; router: Router }[];
  /** Starts the every-minute expiration of unpaid links. Returns a stop function. */
  startExpirationJob(): () => void;
}

/** Real implementation of the orders port. */
const ordersPort: OrdersPort = {
  async recordGatewayPayment({ orderId, amount, transactionId, isTest }) {
    try {
      await recordOrderPayments({
        orderId,
        payments: [{ method: 'PAYMENT_GATEWAY', amount, reference: transactionId }],
        confirmedById: null,
        scope: { isTest },
      });
      return 'recorded';
    } catch (error) {
      if (error instanceof AppError && error.code === ORDERS_ERROR_CODES.orderAlreadyPaid)
        return 'already_paid';
      if (error instanceof AppError && error.code === ORDERS_ERROR_CODES.orderCancelledNoPayment)
        return 'cancelled';
      if (error instanceof AppError) return 'rejected';
      throw error;
    }
  },

  async releaseToKitchen(orderId) {
    const order = await onlinePaymentsRepository.findOrderForPayment(orderId);
    if (!order) return;
    // The KDS listens to order.created; now that the order is paid it passes the kitchen filter.
    orderEvents.emit(ORDER_EVENTS.created, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      isTest: order.isTest,
      occurredAt: new Date(),
    });
  },

  async cancelUnpaid(orderId, isTest, reason) {
    try {
      await transitionOrder({
        orderId,
        to: 'CANCELLED',
        reason,
        scope: { isTest },
        actor: { type: 'system', allowedTransitions: [{ from: 'PENDING', to: 'CANCELLED' }] },
      });
      return true;
    } catch (error) {
      if (error instanceof AppError) return false;
      throw error;
    }
  },
};

export function createOnlinePayments(
  config: OnlinePaymentsConfig | null,
  { notify, logger }: { notify: OrderCustomerNotifier; logger: Logger },
): OnlinePaymentsRuntime | null {
  if (!config) return null;

  const paymentsLogger = logger.child({ component: 'online-payments' });
  const gateway: PaymentGateway | FakeGateway =
    config.kind === 'wompi'
      ? createWompiGateway({ privateKey: config.privateKey, apiUrl: config.apiUrl })
      : createFakeGateway({ publicBaseUrl: config.publicBaseUrl });

  const service = createOnlinePaymentsService({
    gateway,
    repository: onlinePaymentsRepository,
    orders: ordersPort,
    notify,
    getLinkTtlMinutes: async () => (await settingsService.getSettings()).paymentLinkTtlMinutes,
    logger: paymentsLogger,
  });

  const routers =
    config.kind === 'wompi'
      ? [
          {
            path: 'wompi',
            router: createWompiWebhookRouter({
              service,
              eventsSecret: config.eventsSecret,
              logger: paymentsLogger,
            }),
          },
        ]
      : [
          {
            path: 'fake-pay',
            router: createFakeCheckoutRouter({ gateway: gateway as FakeGateway, service }),
          },
        ];

  return {
    service,
    routers,
    startExpirationJob() {
      const timer = setInterval(() => {
        service.expireOverdueLinks().catch((error: unknown) => {
          paymentsLogger.error({ err: error }, 'Payment link expiration job failed');
        });
      }, EXPIRATION_INTERVAL_MS);
      timer.unref();
      return () => clearInterval(timer);
    },
  };
}
