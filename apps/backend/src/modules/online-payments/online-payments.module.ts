import type { Router } from 'express';
import type { Logger } from 'pino';

import { settingsService } from '../settings/index.js';
import { createFakeCheckoutRouter } from './fake-checkout.routes.js';
import { createFakeGateway, type FakeGateway } from './gateways/fake.gateway.js';
import { createWompiGateway } from './gateways/wompi.gateway.js';
import { EXPIRATION_INTERVAL_MS, WEBHOOK_PATHS } from './online-payments.constants.js';
import { ordersPort } from './online-payments.orders-port.js';
import { onlinePaymentsRepository } from './online-payments.repository.js';
import {
  createOnlinePaymentsService,
  type OnlinePaymentsService,
} from './online-payments.service.js';
import type { OrderCustomerNotifier, PaymentGateway } from './online-payments.types.js';
import { createWompiWebhookRouter } from './wompi-webhook.routes.js';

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

export function createOnlinePayments(
  config: OnlinePaymentsConfig | null,
  {
    notify,
    logger,
    testOrdersOnly = false,
  }: {
    notify: OrderCustomerNotifier;
    logger: Logger;
    /** The simulated checkout for test orders only (TEST_PAYMENT_GATEWAY). */
    testOrdersOnly?: boolean;
  },
): OnlinePaymentsRuntime | null {
  if (!config) return null;

  const paymentsLogger = logger.child({
    component: testOrdersOnly ? 'test-payments' : 'online-payments',
  });
  const gateway: PaymentGateway | FakeGateway =
    config.kind === 'wompi'
      ? createWompiGateway({ privateKey: config.privateKey, apiUrl: config.apiUrl })
      : createFakeGateway({ publicBaseUrl: config.publicBaseUrl });

  const service = createOnlinePaymentsService({
    gateway,
    repository: onlinePaymentsRepository,
    orders: ordersPort,
    notify,
    getLinkTtlMinutes: async () => (await settingsService.getSettings()).paymentWindowMinutes,
    testOrdersOnly,
    logger: paymentsLogger,
  });

  const routers =
    config.kind === 'wompi'
      ? [
          {
            path: WEBHOOK_PATHS.wompi,
            router: createWompiWebhookRouter({
              service,
              eventsSecret: config.eventsSecret,
              logger: paymentsLogger,
            }),
          },
        ]
      : [
          {
            path: WEBHOOK_PATHS.fakeCheckout,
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
