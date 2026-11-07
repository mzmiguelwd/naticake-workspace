import { describe, expect, it, vi } from 'vitest';
import { runInUserContext } from '../../shared/context/index.js';
import { createOrdersService } from './orders.service.js';
import type { OrdersRepository, OrderTransaction, OrderStatus } from './orders.types.js';
const id = '56a83972-ecc9-4689-926a-fb2615375dc3';
function setup(status: OrderStatus = 'PAID', confirmed = false) {
  const tx: OrderTransaction = {
    findOrder: vi.fn(async () => ({ id, orderNumber: 12, status })),
    hasConfirmedPayments: vi.fn(async () => confirmed),
    applyTransition: vi.fn(async () => true),
    refundConfirmedPayments: vi.fn(async () => {}),
    recordTransition: vi.fn(async () => {}),
  };
  let committed = false;
  const repository: OrdersRepository = {
    cancellationContext: vi.fn(async () => null),
    transaction: async (work) => {
      const result = await work(tx);
      committed = true;
      return result;
    },
  };
  const publish = vi.fn(async () => {
    expect(committed).toBe(true);
  });
  const service = createOrdersService(repository, publish);
  const cancel = (input = { reason: '  Cliente desistió  ', refundConfirmed: true }) =>
    runInUserContext({ userId: 'actor' }, () => service.cancel(id, input));
  return { tx, repository, publish, service, cancel };
}
describe('HU-12 domain', () => {
  it.each(['PENDING_PAYMENT', 'PAID', 'IN_PREPARATION', 'READY'] as const)(
    'cancels %s with one history and server timestamps',
    async (status) => {
      const { cancel, tx, publish } = setup(status, true);
      const result = await cancel();
      expect(result.status).toBe('CANCELLED');
      expect(tx.applyTransition).toHaveBeenCalledExactlyOnceWith({
        id,
        from: status,
        to: 'CANCELLED',
        reason: 'Cliente desistió',
        at: result.cancelledAt,
        scope: { isTest: false, userId: 'actor' },
      });
      expect(tx.recordTransition).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ from: status, at: result.cancelledAt }),
      );
      expect(tx.refundConfirmedPayments).toHaveBeenCalledOnce();
      expect(publish).toHaveBeenCalledExactlyOnceWith({
        type: 'order.removed',
        id,
        orderNumber: 12,
        status: 'CANCELLED',
        isTest: false,
      });
    },
  );
  it.each(['DELIVERED', 'CANCELLED'] as const)(
    'rejects terminal %s without writing',
    async (status) => {
      const { cancel, tx, publish } = setup(status);
      await expect(cancel()).rejects.toMatchObject({ status: 422, code: 'INVALID_TRANSITION' });
      expect(tx.applyTransition).not.toHaveBeenCalled();
      expect(publish).not.toHaveBeenCalled();
    },
  );
  it('requires explicit refund even for partially confirmed payments', async () => {
    const { cancel, tx } = setup('PENDING_PAYMENT', true);
    await expect(
      cancel({ reason: 'Cliente desistió', refundConfirmed: false }),
    ).rejects.toMatchObject({ code: 'REFUND_REQUIRED', status: 422 });
    expect(tx.applyTransition).not.toHaveBeenCalled();
  });
  it('allows no confirmed payments without confirmation', async () => {
    await expect(
      setup().cancel({ reason: 'Cliente desistió', refundConfirmed: false }),
    ).resolves.toMatchObject({ status: 'CANCELLED' });
  });
  it('stops on conditional conflict', async () => {
    const { cancel, tx, publish } = setup();
    vi.mocked(tx.applyTransition).mockResolvedValue(false);
    await expect(cancel()).rejects.toMatchObject({ status: 409, code: 'STATE_CONFLICT' });
    expect(tx.refundConfirmedPayments).not.toHaveBeenCalled();
    expect(tx.recordTransition).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });
  it.each(['refundConfirmedPayments', 'recordTransition'] as const)(
    'does not publish after %s fails',
    async (method) => {
      const { cancel, tx, publish } = setup();
      vi.mocked(tx[method]).mockRejectedValue(new Error('failure'));
      await expect(cancel()).rejects.toThrow('failure');
      expect(publish).not.toHaveBeenCalled();
    },
  );
  it('requires authenticated context before persistence', async () => {
    const { service, tx } = setup();
    await expect(service.cancel(id, { reason: 'Motivo válido' })).rejects.toThrow();
    expect(tx.findOrder).not.toHaveBeenCalled();
  });
  it.each(['ADMIN', 'DEV', null] as const)(
    'derives scope from role %s rather than sandbox flag',
    async (role) => {
      const { service, tx } = setup();
      await runInUserContext({ userId: 'actor', systemRole: role, isSandbox: role !== 'DEV' }, () =>
        service.cancel(id, { reason: 'Cliente desistió' }),
      );
      expect(tx.findOrder).toHaveBeenCalledWith(id, { userId: 'actor', isTest: role === 'DEV' });
    },
  );
  it('returns 404 for absent/other-scope orders', async () => {
    const { cancel, tx } = setup();
    vi.mocked(tx.findOrder).mockResolvedValue(null);
    await expect(cancel()).rejects.toMatchObject({ status: 404 });
    expect(tx.applyTransition).not.toHaveBeenCalled();
  });
  it('publication failure cannot undo a committed cancellation', async () => {
    const { repository } = setup();
    const failed = vi.fn();
    const service = createOrdersService(
      repository,
      async () => {
        throw new Error('transport');
      },
      failed,
    );
    await expect(
      runInUserContext({ userId: 'actor' }, () =>
        service.cancel(id, { reason: 'Cliente desistió' }),
      ),
    ).resolves.toMatchObject({ status: 'CANCELLED' });
    expect(failed).toHaveBeenCalledOnce();
  });
});
