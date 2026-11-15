import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  order: {
    findMany: vi.fn(),
    count: vi.fn(),
    findFirst: vi.fn(),
  },
}));

vi.mock('../../shared/db/prisma.js', () => ({ prisma: prismaMock }));

import { createOrdersRepository } from './orders.repository.js';

const repository = createOrdersRepository();

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.order.findMany.mockResolvedValue([]);
  prismaMock.order.count.mockResolvedValue(0);
  prismaMock.order.findFirst.mockResolvedValue(null);
});

describe('HU-11 order-list repository', () => {
  it('applies filters, scoped test data, deterministic ordering, and 20-item pagination', async () => {
    const scheduledFrom = new Date('2026-11-20T00:00:00.000Z');
    const scheduledTo = new Date('2026-11-21T00:00:00.000Z');

    await repository.listOrders({
      statuses: ['PENDING_PAYMENT', 'PAID'],
      deliveryMethod: 'DELIVERY',
      scheduledFrom,
      scheduledTo,
      search: '+57 300 123 4567',
      isTest: true,
      skip: 20,
      take: 20,
    });

    const expectedWhere = {
      isTest: true,
      status: { in: ['PENDING_PAYMENT', 'PAID'] },
      deliveryMethod: 'DELIVERY',
      scheduledFor: { gte: scheduledFrom, lte: scheduledTo },
      OR: [
        { customerPhone: { contains: '573001234567' } },
        { orderNumber: 573001234567 },
      ],
    };
    expect(prismaMock.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
        orderBy: [{ scheduledFor: 'asc' }, { id: 'asc' }],
        skip: 20,
        take: 20,
      }),
    );
    expect(prismaMock.order.count).toHaveBeenCalledWith({ where: expectedWhere });
  });

  it('does not impose a status filter when an authorized user did not request one', async () => {
    await repository.listOrders({
      statuses: undefined,
      isTest: false,
      skip: 0,
      take: 20,
    });

    expect(prismaMock.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isTest: false } }),
    );
  });

  it('looks up detail within the active data mode and orders history chronologically', async () => {
    await repository.findOrderById('order-1', true, false);

    expect(prismaMock.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order-1', isTest: true },
        select: expect.objectContaining({
          items: expect.any(Object),
          statusHistory: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            select: expect.any(Object),
          },
        }),
      }),
    );
  });
});
