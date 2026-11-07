import { describe, expect, it, vi } from 'vitest';
import { createCancellationFlow, validateCancellation } from './cancellation-flow';
import { OrdersApiError } from './orders.api';
import type { CancellationContext } from './orders.types';
const order: CancellationContext = {
  id: 'id',
  orderNumber: 12,
  status: 'PAID',
  requiresRefundConfirmation: true,
};
function setup() {
  const api = {
    lookup: vi.fn(async () => order),
    cancel: vi.fn(async () => ({
      id: 'id',
      orderNumber: 12,
      status: 'CANCELLED' as const,
      cancelledAt: new Date().toISOString(),
    })),
  };
  const changed = vi.fn();
  const flow = createCancellationFlow(changed, api);
  return { flow, api, changed };
}
describe('HU-12 cancellation interaction', () => {
  it.each(['', '0', '-1', '1.5', '2147483648'])(
    'validates search %s before requesting',
    async (number) => {
      const { flow, api } = setup();
      await flow.lookup(number);
      expect(api.lookup).not.toHaveBeenCalled();
    },
  );
  it('looks up and opens real context', async () => {
    const { flow, api } = setup();
    await flow.lookup('12');
    expect(api.lookup).toHaveBeenCalledWith(12);
    flow.open();
    expect(flow.snapshot().dialog).toBe(true);
  });
  it('invalidates the selected identity and dialog on edit, even when returning to the old number', async () => {
    const { flow, api } = setup();
    await flow.lookup('12');
    flow.open();
    flow.changeNumber('13');
    expect(flow.snapshot()).toMatchObject({ searchNumber: '13', order: null, dialog: false });
    flow.open();
    await flow.cancel('Motivo válido', true);
    expect(flow.snapshot().dialog).toBe(false);
    expect(api.cancel).not.toHaveBeenCalled();
    flow.changeNumber('12');
    flow.open();
    expect(flow.snapshot().order).toBeNull();
    expect(flow.snapshot().dialog).toBe(false);
    await flow.lookup();
    flow.open();
    expect(flow.snapshot().dialog).toBe(true);
    expect(api.lookup).toHaveBeenCalledTimes(2);
  });
  it('keeps the in-flight lookup identity locked when an edit is attempted', async () => {
    const { flow, api } = setup();
    let finish!: (value: CancellationContext) => void;
    api.lookup.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const pending = flow.lookup('12');
    flow.changeNumber('13');
    await flow.lookup('13');
    expect(flow.snapshot()).toMatchObject({ searchNumber: '12', busy: true, order: null });
    expect(api.lookup).toHaveBeenCalledOnce();
    finish(order);
    await pending;
    expect(flow.snapshot()).toMatchObject({ searchNumber: '12', order });
    flow.changeNumber('13');
    expect(flow.snapshot().order).toBeNull();
  });
  it('keeps a submitted cancellation locked and preserves uncertain recovery across edits', async () => {
    const { flow, api } = setup();
    let fail!: (error: Error) => void;
    api.cancel.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          fail = reject;
        }),
    );
    await flow.lookup('12');
    flow.open();
    const pending = flow.cancel('Motivo válido', true);
    flow.changeNumber('13');
    expect(flow.snapshot()).toMatchObject({ searchNumber: '12', busy: true, dialog: true });
    fail(new TypeError('network'));
    await pending;
    flow.changeNumber('13');
    expect(flow.snapshot()).toMatchObject({ searchNumber: '13', uncertain: true, order: null });
    flow.open();
    await flow.cancel('Motivo válido', true);
    expect(api.cancel).toHaveBeenCalledOnce();
    api.lookup.mockResolvedValue({ ...order, id: 'new-id', orderNumber: 13 });
    await flow.lookup();
    expect(flow.snapshot()).toMatchObject({ uncertain: false, order: { id: 'new-id' } });
    flow.open();
    expect(flow.snapshot().dialog).toBe(true);
  });
  it.each(['', '    ', 'abcd', 'x'.repeat(201)])('validates reason %s', (reason) =>
    expect(validateCancellation(reason, true, false)).not.toBeNull(),
  );
  it('requires external refund confirmation and trims reason', async () => {
    const { flow, api } = setup();
    await flow.lookup('12');
    flow.open();
    await flow.cancel('  Motivo válido  ', false);
    expect(api.cancel).not.toHaveBeenCalled();
    await flow.cancel('  Motivo válido  ', true);
    expect(api.cancel).toHaveBeenCalledExactlyOnceWith('id', {
      reason: 'Motivo válido',
      refundConfirmed: true,
    });
    expect(flow.snapshot().order?.status).toBe('CANCELLED');
  });
  it('locks duplicates and does not optimistically cancel', async () => {
    const { flow, api } = setup();
    let finish!: (value: Awaited<ReturnType<typeof api.cancel>>) => void;
    api.cancel.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await flow.lookup('12');
    flow.open();
    const pending = flow.cancel('Motivo válido', true);
    await flow.cancel('Motivo válido', true);
    expect(api.cancel).toHaveBeenCalledOnce();
    expect(flow.snapshot()).toMatchObject({ busy: true, order: { status: 'PAID' } });
    finish({ id: 'id', orderNumber: 12, status: 'CANCELLED', cancelledAt: 'date' });
    await pending;
    expect(flow.snapshot().busy).toBe(false);
  });
  it('locks duplicate lookups while loading', async () => {
    const { flow, api } = setup();
    let finish!: (value: CancellationContext) => void;
    api.lookup.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const pending = flow.lookup('12');
    await flow.lookup('12');
    expect(flow.snapshot().busy).toBe(true);
    expect(api.lookup).toHaveBeenCalledOnce();
    finish(order);
    await pending;
  });
  it.each([401, 403, 404, 409, 422, 500])(
    'handles HTTP %i without retrying cancellation',
    async (status) => {
      const { flow, api } = setup();
      await flow.lookup('12');
      flow.open();
      api.cancel.mockRejectedValue(new OrdersApiError(status, 'ERROR', 'Mensaje'));
      await flow.cancel('Motivo válido', true);
      expect(api.cancel).toHaveBeenCalledOnce();
      expect(flow.snapshot()).toMatchObject({ busy: false, order: null, dialog: false });
      flow.open();
      await flow.cancel('Motivo válido', true);
      expect(api.cancel).toHaveBeenCalledOnce();
    },
  );
  it('requires new lookup after uncertain result and recognizes committed cancellation', async () => {
    const { flow, api } = setup();
    await flow.lookup('12');
    flow.open();
    api.cancel.mockRejectedValue(new TypeError('network'));
    await flow.cancel('Motivo válido', true);
    expect(flow.snapshot().uncertain).toBe(true);
    flow.open();
    await flow.cancel('Motivo válido', true);
    expect(api.cancel).toHaveBeenCalledOnce();
    api.lookup.mockResolvedValue({ ...order, status: 'CANCELLED' });
    await flow.lookup('12');
    flow.open();
    expect(flow.snapshot()).toMatchObject({
      uncertain: false,
      dialog: false,
      order: { status: 'CANCELLED' },
    });
  });
  it.each([401, 403, 404, 409, 422])('handles lookup HTTP %i', async (status) => {
    const { flow, api } = setup();
    api.lookup.mockRejectedValue(new OrdersApiError(status, 'ERROR', 'Mensaje'));
    await flow.lookup('12');
    expect(flow.snapshot()).toMatchObject({ busy: false, order: null });
    expect(flow.snapshot().message).not.toBe('');
  });
});
