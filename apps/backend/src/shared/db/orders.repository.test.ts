import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from './prisma.js';
import { createOrdersRepository } from '../../modules/orders/orders.repository.js';
import { createOrdersService } from '../../modules/orders/orders.service.js';
import { runInUserContext } from '../context/index.js';
vi.mock('./prisma.js', () => ({
  prisma: { order: { findFirst: vi.fn() }, $transaction: vi.fn() },
}));
const scope = { userId: 'actor', isTest: false };
const id = '56a83972-ecc9-4689-926a-fb2615375dc3';
const tx = {
  order: { findFirst: vi.fn(), updateMany: vi.fn() },
  payment: { count: vi.fn(), updateMany: vi.fn() },
  orderStatusHistory: { create: vi.fn() },
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation((async (
    work: (client: typeof tx) => Promise<unknown>,
  ) => work(tx)) as never);
  tx.order.findFirst.mockResolvedValue({ id, orderNumber: 12, status: 'PAID' });
  tx.order.updateMany.mockResolvedValue({ count: 1 });
  tx.payment.count.mockResolvedValue(2);
});
const repository = createOrdersRepository();
const service = createOrdersService(repository);
const cancel = () =>
  runInUserContext({ userId: 'actor' }, () =>
    service.cancel(id, { reason: 'Motivo válido', refundConfirmed: true }),
  );
describe('HU-12 persistence operations (doubles, not PostgreSQL guarantees)', () => {
  it('uses Serializable and scoped conditional writes preserving other columns', async () => {
    await cancel();
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'Serializable',
    });
    expect(tx.order.findFirst).toHaveBeenCalledWith({
      where: { id, isTest: false },
      select: { id: true, orderNumber: true, status: true },
    });
    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id, isTest: false, status: 'PAID' },
      data: { status: 'CANCELLED', cancelledAt: expect.any(Date) },
    });
    expect(tx.payment.count).toHaveBeenCalledWith({
      where: { orderId: id, status: 'CONFIRMED', order: { isTest: false } },
    });
    expect(tx.payment.updateMany).toHaveBeenCalledWith({
      where: { orderId: id, status: 'CONFIRMED', order: { isTest: false } },
      data: { status: 'REFUNDED' },
    });
    expect(tx.orderStatusHistory.create).toHaveBeenCalledWith({
      data: {
        orderId: id,
        fromStatus: 'PAID',
        toStatus: 'CANCELLED',
        reason: 'Motivo válido',
        changedById: 'actor',
        createdAt: expect.any(Date),
      },
    });
    expect(tx.order.updateMany.mock.calls[0]?.[0].data.cancelledAt).toEqual(
      tx.orderStatusHistory.create.mock.calls[0]?.[0].data.createdAt,
    );
  });
  it('queries context with a minimal selection and omits payments', async () => {
    vi.mocked(prisma.order.findFirst).mockResolvedValue({
      id,
      orderNumber: 12,
      status: 'PAID',
      payments: [{ id: 'payment' }],
    } as never);
    expect(await repository.cancellationContext(12, scope)).toEqual({
      id,
      orderNumber: 12,
      status: 'PAID',
      requiresRefundConfirmation: true,
    });
    expect(prisma.order.findFirst).toHaveBeenCalledWith({
      where: { orderNumber: 12, isTest: false },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        payments: { where: { status: 'CONFIRMED' }, select: { id: true }, take: 1 },
      },
    });
  });
  it('converts serialization failure without retry', async () => {
    vi.mocked(prisma.$transaction).mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('internal', { code: 'P2034', clientVersion: '7' }),
    );
    await expect(cancel()).rejects.toMatchObject({ code: 'STATE_CONFLICT', status: 409 });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });
  it('propagates history failure from the transaction boundary', async () => {
    tx.orderStatusHistory.create.mockRejectedValue(new Error('history failure'));
    await expect(cancel()).rejects.toThrow('No fue posible guardar la cancelación');
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });
});
