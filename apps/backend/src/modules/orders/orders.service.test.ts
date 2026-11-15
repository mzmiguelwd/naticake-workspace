import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RequestContext } from '../../shared/context/index.js';
import { createOrdersService } from './orders.service.js';
import type { OrderDetailRecord, OrderListRecord, OrdersRepository } from './orders.types.js';

const scheduledFor = new Date('2026-11-20T15:00:00.000Z');
const order: OrderListRecord = {
  id: 'order-1',
  orderNumber: 1042,
  status: 'PAID',
  deliveryMethod: 'PICKUP',
  scheduledFor,
  createdAt: new Date('2026-11-15T10:00:00.000Z'),
  readyAt: null,
  readyNotifiedAt: null,
  subtotal: '100000',
  total: '110000',
  deliveryFee: '10000',
  customer: { phone: '573001234567', name: 'Ana' },
};
const detail: OrderDetailRecord = {
  id: 'order-1',
  orderNumber: 1042,
  status: 'READY',
  deliveryMethod: 'PICKUP',
  scheduledFor,
  createdAt: new Date('2026-11-15T10:00:00.000Z'),
  readyAt: new Date('2026-11-20T14:30:00.000Z'),
  readyNotifiedAt: null,
  deliveryAddress: null,
  deliveryNotes: null,
  customer: { phone: '573001234567', name: 'Ana' },
  items: [
    {
      id: 'item-1',
      productId: 'product-1',
      productName: 'Torta',
      quantity: 1,
      unitPrice: 100000,
      lineTotal: 100000,
    },
  ],
  statusHistory: [
    {
      id: 'history-1',
      fromStatus: 'IN_PREPARATION',
      toStatus: 'READY',
      reason: null,
      createdAt: new Date('2026-11-20T14:30:00.000Z'),
      changedBy: { id: 'user-1', name: 'Cajero' },
    },
  ],
  subtotal: 100000,
  total: 110000,
  deliveryFee: 10000,
  payments: [
    {
      id: 'payment-1',
      method: 'CASH',
      status: 'CONFIRMED',
      amount: 110000,
      reference: null,
      createdAt: new Date('2026-11-15T10:00:00.000Z'),
      confirmedAt: new Date('2026-11-15T10:05:00.000Z'),
      confirmedBy: { id: 'user-1', name: 'Cajero' },
    },
  ],
};

let context: RequestContext;
const repository: OrdersRepository = {
  listOrders: vi.fn().mockResolvedValue({ items: [order], total: 1 }),
  findOrderById: vi.fn().mockResolvedValue(detail),
};
const service = createOrdersService(repository, () => context);

beforeEach(() => {
  vi.clearAllMocks();
  context = {
    actor: 'user',
    userId: 'cashier',
    systemRole: null,
    isSandbox: false,
    requestId: 'test',
  };
  vi.mocked(repository.listOrders).mockResolvedValue({ items: [order], total: 1 });
  vi.mocked(repository.findOrderById).mockResolvedValue(detail);
});

describe('HU-11 order listing service', () => {
  it('uses 20-item pages and returns financial fields only when permitted', async () => {
    const result = await service.listOrders({}, true);

    expect(repository.listOrders).toHaveBeenCalledWith(
      expect.objectContaining({ isTest: false, skip: 0, take: 20 }),
    );
    expect(result).toMatchObject({
      page: 1,
      pageSize: 20,
      total: 1,
      totalPages: 1,
      items: [{ subtotal: 100000, total: 110000, deliveryFee: 10000 }],
    });

    const kitchenResult = await service.listOrders({}, false);
    expect(repository.listOrders).toHaveBeenLastCalledWith(
      expect.objectContaining({
        statuses: ['PAID', 'IN_PREPARATION', 'READY'],
      }),
    );
    expect(kitchenResult.items[0]).not.toHaveProperty('total');
    expect(kitchenResult.items[0]).not.toHaveProperty('subtotal');
    expect(kitchenResult.items[0]).not.toHaveProperty('deliveryFee');
  });

  it('validates filters and converts them into repository filters and page offsets', async () => {
    await service.listOrders(
      {
        status: ['PENDING_PAYMENT', 'PAID'],
        deliveryMethod: 'DELIVERY',
        scheduledFrom: '2026-11-20T00:00:00.000Z',
        scheduledTo: '2026-11-21T00:00:00.000Z',
        search: '+57 300 123 4567',
        page: '3',
      },
      true,
    );

    expect(repository.listOrders).toHaveBeenCalledWith({
      statuses: ['PENDING_PAYMENT', 'PAID'],
      deliveryMethod: 'DELIVERY',
      scheduledFrom: new Date('2026-11-20T00:00:00.000Z'),
      scheduledTo: new Date('2026-11-21T00:00:00.000Z'),
      search: '+57 300 123 4567',
      isTest: false,
      skip: 40,
      take: 20,
    });
  });

  it('intersects requested statuses with the allowed list for users without financial access', async () => {
    await service.listOrders(
      { status: ['PENDING_PAYMENT', 'READY'] },
      false,
    );

    expect(repository.listOrders).toHaveBeenCalledWith(
      expect.objectContaining({ statuses: ['READY'] }),
    );
  });

  it('scopes DEV users to test orders regardless of the sandbox header value', async () => {
    context = { ...context, userId: 'dev', systemRole: 'DEV', isSandbox: false };

    await service.listOrders({}, true);

    expect(repository.listOrders).toHaveBeenCalledWith(expect.objectContaining({ isTest: true }));
  });

  it.each([
    { scheduledFrom: 'invalid' },
    {
      scheduledFrom: '2026-11-22T00:00:00.000Z',
      scheduledTo: '2026-11-21T00:00:00.000Z',
    },
    { unexpected: 'value' },
  ])('rejects invalid filters before querying orders: %j', async (query) => {
    await expect(service.listOrders(query, true)).rejects.toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
    });
    expect(repository.listOrders).not.toHaveBeenCalled();
  });

  it('returns items and responsible status history, omitting financial details when unauthorized', async () => {
    const result = await service.getOrderDetail('order-1', false);

    expect(repository.findOrderById).toHaveBeenCalledWith('order-1', false, false);
    expect(result.items[0]).not.toHaveProperty('unitPrice');
    expect(result.items[0]).not.toHaveProperty('lineTotal');
    expect(result).not.toHaveProperty('subtotal');
    expect(result).not.toHaveProperty('total');
    expect(result).not.toHaveProperty('deliveryFee');
    expect(result).not.toHaveProperty('payments');
    expect(result.statusHistory).toMatchObject([
      { toStatus: 'READY', changedBy: { id: 'user-1', name: 'Cajero' } },
    ]);
  });

  it('includes payment and monetary details when authorized', async () => {
    const result = await service.getOrderDetail('order-1', true);

    expect(repository.findOrderById).toHaveBeenCalledWith('order-1', false, true);
    expect(result).toMatchObject({
      subtotal: 100000,
      total: 110000,
      deliveryFee: 10000,
      items: [{ unitPrice: 100000, lineTotal: 100000 }],
      payments: [{ amount: 110000, status: 'CONFIRMED' }],
    });
  });

  it('returns the same not-found response for missing orders and orders from another mode', async () => {
    vi.mocked(repository.findOrderById).mockResolvedValue(null);

    await expect(service.getOrderDetail('missing-order', false)).rejects.toMatchObject({
      status: 404,
      code: 'ORDER_NOT_FOUND',
    });
  });

  it('hides payment-pending orders from users without financial access', async () => {
    vi.mocked(repository.findOrderById).mockResolvedValue({
      ...detail,
      status: 'PENDING_PAYMENT',
    });

    await expect(service.getOrderDetail('order-1', false)).rejects.toMatchObject({
      status: 404,
      code: 'ORDER_NOT_FOUND',
    });
  });

  it('scopes detail lookups to test data for DEV users', async () => {
    context = { ...context, userId: 'dev', systemRole: 'DEV', isSandbox: false };

    await service.getOrderDetail('order-1', true);

    expect(repository.findOrderById).toHaveBeenCalledWith('order-1', true, true);
  });
});
