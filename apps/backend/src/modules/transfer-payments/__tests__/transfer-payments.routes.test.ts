import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { requestContextStore } from '../../../shared/context/index.js';
import { httpErrors } from '../../../shared/errors/app-error.js';
import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createTransferPaymentsRouter } from '../transfer-payments.routes.js';
import type { TransferPaymentsService } from '../transfer-payments.service.js';

const PAYMENT_ID = '0b7c2d43-3a1e-4bb6-9d51-6a3a9c2a0c11';
const ORDER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const SESSION_ID = '3f0e5c2a-8d4b-4c1e-9a7f-2b6d8e1c4a90';
const cashier = {
  id: 'cashier-1',
  isActive: true,
  role: { id: 'role-c', name: 'Cashier', systemRole: null },
  permissions: ['transfers:verify'],
};

function buildService(): TransferPaymentsService {
  return {
    listForSession: vi.fn(async () => []),
    getProofFile: vi.fn(async () => ({
      data: Buffer.from('%PDF-1.7'),
      mimeType: 'application/pdf',
    })),
    confirm: vi.fn(async () => ({ status: 'confirmed' })),
    reject: vi.fn(async () => ({ status: 'rejected' })),
  } as unknown as TransferPaymentsService;
}

function createApp(service: TransferPaymentsService, canReview = true) {
  const authenticate: RequestHandler = (req, _res, next) => {
    req.user = cashier as never;
    req.log = { error: vi.fn() } as unknown as typeof req.log;
    requestContextStore.run(
      { userId: cashier.id, systemRole: null, isTest: false, requestId: 'req', actor: 'user' },
      () => next(),
    );
  };
  const app = express();
  app.use(express.json());
  app.use(
    '/transfer-payments',
    createTransferPaymentsRouter(service, {
      authenticate,
      requireVerify: (_req, _res, next) => next(canReview ? undefined : httpErrors.forbidden()),
    }),
  );
  app.use(errorHandler);
  return app;
}

describe('transfer payments routes', () => {
  it('is only for staff who verify transfers', async () => {
    const res = await request(createApp(buildService(), false)).get(
      `/transfer-payments?sessionId=${SESSION_ID}`,
    );
    expect(res.status).toBe(403);
  });

  it("lists the open orders of the chat's customer", async () => {
    const service = buildService();
    const res = await request(createApp(service)).get(`/transfer-payments?sessionId=${SESSION_ID}`);

    expect(res.status).toBe(200);
    expect(service.listForSession).toHaveBeenCalledWith(SESSION_ID, { isTest: false });
  });

  it('serves the proof privately, never cached', async () => {
    const res = await request(createApp(buildService())).get(
      `/transfer-payments/${PAYMENT_ID}/proof`,
    );

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['cache-control']).toBe('private, no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('confirms the order with the amount seen in the bank and the reviewer', async () => {
    const service = buildService();
    const res = await request(createApp(service))
      .post(`/transfer-payments/orders/${ORDER_ID}/confirm`)
      .send({ amount: 33000, reference: '  ' });

    expect(res.status).toBe(200);
    expect(service.confirm).toHaveBeenCalledWith({
      orderId: ORDER_ID,
      amount: 33000,
      reference: undefined,
      reviewedById: 'cashier-1',
      scope: { isTest: false },
    });
  });

  it('validates the amount, the reason and the payment id', async () => {
    const app = createApp(buildService());

    expect(
      (
        await request(app)
          .post(`/transfer-payments/orders/${ORDER_ID}/confirm`)
          .send({ amount: -1 })
      ).status,
    ).toBe(422);
    expect(
      (await request(app).post(`/transfer-payments/${PAYMENT_ID}/reject`).send({ reason: 'no' }))
        .status,
    ).toBe(422);
    expect((await request(app).get('/transfer-payments/not-a-uuid/proof')).status).toBe(422);
    expect((await request(app).get('/transfer-payments?sessionId=nope')).status).toBe(422);
  });
});
