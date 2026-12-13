import { createHash } from 'node:crypto';

import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createLogger } from '../../../shared/logger/create-logger.js';
import { createFakeCheckoutRouter } from '../fake-checkout.routes.js';
import { createFakeGateway } from '../gateways/fake.gateway.js';
import type { OnlinePaymentsService } from '../online-payments.service.js';
import { createWompiWebhookRouter } from '../wompi-webhook.routes.js';

const SECRET = 'test_events_secret';
const logger = createLogger({ level: 'silent' });

function buildService() {
  return {
    handleTransaction: vi.fn(async () => 'confirmed' as const),
  } as unknown as OnlinePaymentsService;
}

function wompiApp(service: OnlinePaymentsService) {
  const app = express();
  app.use((req, _res, next) => {
    req.log = logger;
    next();
  });
  app.use('/webhooks/wompi', createWompiWebhookRouter({ service, eventsSecret: SECRET, logger }));
  app.use(errorHandler);
  return app;
}

function event(secret = SECRET) {
  const transaction = { id: 'tx-1', status: 'APPROVED', amount_in_cents: 1600000 };
  const timestamp = 1796572800;
  const checksum = createHash('sha256')
    .update(
      `${transaction.id}${transaction.status}${transaction.amount_in_cents}${timestamp}${secret}`,
    )
    .digest('hex');
  return JSON.stringify({
    event: 'transaction.updated',
    data: { transaction },
    signature: {
      properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
      checksum,
    },
    timestamp,
  });
}

describe('POST /webhooks/wompi', () => {
  it('handles a correctly signed transaction event', async () => {
    const service = buildService();
    const res = await request(wompiApp(service))
      .post('/webhooks/wompi')
      .set('Content-Type', 'application/json')
      .send(event());

    expect(res.status).toBe(200);
    expect(service.handleTransaction).toHaveBeenCalledWith('tx-1');
  });

  it('rejects a forged event with 401', async () => {
    const service = buildService();
    const res = await request(wompiApp(service))
      .post('/webhooks/wompi')
      .set('Content-Type', 'application/json')
      .send(event('forged'));

    expect(res.status).toBe(401);
    expect(service.handleTransaction).not.toHaveBeenCalled();
  });
});

describe('fake checkout (development)', () => {
  it('shows the order and simulates an approved payment', async () => {
    const gateway = createFakeGateway({ publicBaseUrl: 'https://tunnel.test/' });
    const service = buildService();
    const app = express();
    app.use('/webhooks/fake-pay', createFakeCheckoutRouter({ gateway, service }));
    app.use(errorHandler);

    const { providerLinkId, url } = await gateway.createPaymentLink({
      orderId: 'order-1',
      orderNumber: 128,
      amountInCents: 1600000,
      expiresAt: new Date(),
      description: 'Pedido #128',
    });
    expect(url).toBe(`https://tunnel.test/webhooks/fake-pay/${providerLinkId}`);

    const page = await request(app).get(`/webhooks/fake-pay/${providerLinkId}`);
    expect(page.status).toBe(200);
    expect(page.text).toContain('Pedido #128');

    const paid = await request(app).post(`/webhooks/fake-pay/${providerLinkId}`);
    expect(paid.status).toBe(200);
    expect(service.handleTransaction).toHaveBeenCalledWith(expect.stringMatching(/^fake-tx-/));
  });

  it('answers 404 for unknown links', async () => {
    const app = express();
    app.use(
      '/webhooks/fake-pay',
      createFakeCheckoutRouter({
        gateway: createFakeGateway({ publicBaseUrl: 'https://t' }),
        service: buildService(),
      }),
    );
    app.use(errorHandler);

    expect((await request(app).get('/webhooks/fake-pay/nope')).status).toBe(404);
  });
});
