import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../shared/context/index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../shared/context/index.js')>();

  return {
    ...actual,
    getDataScope: vi.fn(),
  };
});

vi.mock('../queries/order-queries.service.js', () => ({
  listOrders: vi.fn(),
  getOrderDetail: vi.fn(),
}));

vi.mock('../transitions/order-transitions.service.js', () => ({
  getCancellationContext: vi.fn(),
  transitionOrder: vi.fn(),
}));

vi.mock('../editing/order-editing.service.js', () => ({
  updateOrder: vi.fn(),
}));

vi.mock('../payments/order-payments.service.js', () => ({
  recordOrderPayments: vi.fn(),
}));

import { getDataScope } from '../../../shared/context/index.js';
import { errorHandler } from '../../../shared/errors/error-handler.js';
import { PERMISSIONS } from '../../../shared/permissions/permissions.js';
import type { RequestUser } from '../../auth/index.js';
import type { createOrderCreationService } from '../creation/order-creation.service.js';
import { updateOrder } from '../editing/order-editing.service.js';
import { createOrdersController } from '../orders.controller.js';
import { createOrdersRouter } from '../orders.routes.js';
import * as orderPaymentsService from '../payments/order-payments.service.js';
import * as orderQueriesService from '../queries/order-queries.service.js';
import * as orderTransitionsService from '../transitions/order-transitions.service.js';

const ORDER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const allowAll: RequestHandler = (_req, _res, next) => next();
const denyAll: RequestHandler = (_req, _res, next) => next(new Error('should not be reached'));

type OrderCreationService = ReturnType<typeof createOrderCreationService>;

function withUser(overrides: Partial<RequestUser> = {}): RequestHandler {
  return (req, _res, next) => {
    req.user = {
      id: 'user-1',
      username: 'staff',
      email: 'staff@naticake.test',
      name: 'Staff',
      isActive: true,
      role: { id: 'role-1', name: 'Cashier', systemRole: null },
      permissions: [PERMISSIONS.ordersView],
      ...overrides,
    };
    next();
  };
}

function createApp(
  orderCreationService: OrderCreationService,
  guards: {
    authenticate?: RequestHandler;
    requireView?: RequestHandler;
    requireCreate?: RequestHandler;
    requireCancel?: RequestHandler;
    requireEdit?: RequestHandler;
    requireConfirmPayment?: RequestHandler;
  } = {},
) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.log = { error: vi.fn() } as unknown as typeof req.log;
    next();
  });
  app.use(
    '/orders',
    createOrdersRouter(createOrdersController(orderCreationService), {
      authenticate: guards.authenticate ?? withUser(),
      requireView: guards.requireView ?? allowAll,
      requireCreate: guards.requireCreate ?? allowAll,
      requireCancel: guards.requireCancel ?? allowAll,
      requireEdit: guards.requireEdit ?? allowAll,
      requireConfirmPayment: guards.requireConfirmPayment ?? allowAll,
    }),
  );
  app.use(errorHandler);

  return app;
}

let creationService: OrderCreationService;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getDataScope).mockReturnValue({ isTest: false });
  creationService = { create: vi.fn().mockResolvedValue({ id: ORDER_ID }) };
});

describe('GET /orders', () => {
  it('passes includeFinancials=false when user lacks orders:view_financials', async () => {
    vi.mocked(orderQueriesService.listOrders).mockResolvedValue({
      data: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });

    const response = await request(createApp(creationService)).get('/orders?status=PENDING');

    expect(response.status).toBe(200);
    expect(orderQueriesService.listOrders).toHaveBeenCalledWith(
      { status: ['PENDING'], page: 1 },
      false,
    );
  });

  it('passes includeFinancials=true when user has orders:view_financials', async () => {
    vi.mocked(orderQueriesService.listOrders).mockResolvedValue({
      data: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });

    const app = createApp(creationService, {
      authenticate: withUser({
        permissions: [PERMISSIONS.ordersView, PERMISSIONS.ordersViewFinancials],
      }),
    });

    const response = await request(app).get('/orders');

    expect(response.status).toBe(200);
    expect(orderQueriesService.listOrders).toHaveBeenCalledWith({ page: 1 }, true);
  });

  it('rejects client-supplied scope fields like isTest and non-UUID eventId with 422', async () => {
    const app = createApp(creationService);

    expect((await request(app).get('/orders?isTest=true')).status).toBe(422);
    expect((await request(app).get('/orders?eventId=not-a-uuid')).status).toBe(422);
    expect(orderQueriesService.listOrders).not.toHaveBeenCalled();
  });
});

describe('POST /orders', () => {
  it('delegates to orderCreationService with POS actor and active scope', async () => {
    const response = await request(createApp(creationService))
      .post('/orders')
      .send({ deliveryMethod: 'PICKUP' });

    expect(response.status).toBe(201);
    expect(creationService.create).toHaveBeenCalledWith(
      { deliveryMethod: 'PICKUP' },
      { createdById: 'user-1', source: 'POS' },
      { isTest: false },
    );
  });
});

describe('GET /orders/cancellation-context', () => {
  it('matches before /:id and validates orderNumber', async () => {
    vi.mocked(orderTransitionsService.getCancellationContext).mockResolvedValue({
      id: ORDER_ID,
      orderNumber: 42,
      status: 'PENDING',
      requiresRefundConfirmation: false,
    });

    const response = await request(createApp(creationService)).get(
      '/orders/cancellation-context?orderNumber=42',
    );

    expect(response.status).toBe(200);
    expect(orderTransitionsService.getCancellationContext).toHaveBeenCalledWith(42);
    expect(orderQueriesService.getOrderDetail).not.toHaveBeenCalled();
  });
});

describe('PATCH /orders/:id', () => {
  it('rejects an empty update payload with 422', async () => {
    const response = await request(createApp(creationService))
      .patch(`/orders/${ORDER_ID}`)
      .send({});

    expect(response.status).toBe(422);
    expect(updateOrder).not.toHaveBeenCalled();
  });

  it('delegates valid edits to updateOrder', async () => {
    vi.mocked(updateOrder).mockResolvedValue({ id: ORDER_ID } as never);

    const response = await request(createApp(creationService))
      .patch(`/orders/${ORDER_ID}`)
      .send({ deliveryNotes: 'Timbre dañado' });

    expect(response.status).toBe(200);
    expect(updateOrder).toHaveBeenCalledWith({
      orderId: ORDER_ID,
      input: { deliveryNotes: 'Timbre dañado' },
      editedById: 'user-1',
      scope: { isTest: false },
    });
  });
});

describe('POST /orders/:id/cancel & /transition & /payments', () => {
  it('delegates cancel to transitionOrder with to=CANCELLED', async () => {
    vi.mocked(orderTransitionsService.transitionOrder).mockResolvedValue({ id: ORDER_ID } as never);

    const response = await request(createApp(creationService))
      .post(`/orders/${ORDER_ID}/cancel`)
      .send({ reason: 'Cliente canceló', refundConfirmed: true });

    expect(response.status).toBe(200);
    expect(orderTransitionsService.transitionOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: ORDER_ID,
        to: 'CANCELLED',
        reason: 'Cliente canceló',
        refundConfirmed: true,
      }),
    );
  });

  it('delegates transition to transitionOrder', async () => {
    vi.mocked(orderTransitionsService.transitionOrder).mockResolvedValue({ id: ORDER_ID } as never);

    const response = await request(createApp(creationService))
      .post(`/orders/${ORDER_ID}/transition`)
      .send({ to: 'READY' });

    expect(response.status).toBe(200);
    expect(orderTransitionsService.transitionOrder).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: ORDER_ID, to: 'READY' }),
    );
  });

  it('delegates payments to orderPaymentsService', async () => {
    vi.mocked(orderPaymentsService.recordOrderPayments).mockResolvedValue({
      id: ORDER_ID,
      orderNumber: 1,
      status: 'PENDING',
      paymentStatus: 'PAID',
      isTest: false,
      total: 50000,
      paidAmount: 50000,
      balance: 0,
      paidAt: new Date(),
    });

    const response = await request(createApp(creationService))
      .post(`/orders/${ORDER_ID}/payments`)
      .send({ payments: [{ method: 'CASH', amount: 50000 }] });

    expect(response.status).toBe(200);
    expect(orderPaymentsService.recordOrderPayments).toHaveBeenCalledWith({
      orderId: ORDER_ID,
      payments: [{ method: 'CASH', amount: 50000 }],
      confirmedById: 'user-1',
      scope: { isTest: false },
    });
  });
});

describe('access control', () => {
  it('enforces route-level permission guards before handlers', async () => {
    const app = createApp(creationService, {
      requireView: denyAll,
      requireCreate: denyAll,
      requireCancel: denyAll,
      requireEdit: denyAll,
      requireConfirmPayment: denyAll,
    });

    await request(app).get('/orders');
    await request(app).post('/orders').send({});
    await request(app).get('/orders/cancellation-context?orderNumber=1');
    await request(app).patch(`/orders/${ORDER_ID}`).send({ deliveryNotes: 'X' });
    await request(app).post(`/orders/${ORDER_ID}/payments`).send({ payments: [] });

    expect(orderQueriesService.listOrders).not.toHaveBeenCalled();
    expect(creationService.create).not.toHaveBeenCalled();
    expect(orderTransitionsService.getCancellationContext).not.toHaveBeenCalled();
    expect(updateOrder).not.toHaveBeenCalled();
    expect(orderPaymentsService.recordOrderPayments).not.toHaveBeenCalled();
  });
});
