import { describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../../shared/logger/create-logger.js';
import { EXPIRED_CANCEL_REASON, TRANSFER_MESSAGES } from '../transfer-payments.constants.js';
import type { TransferPaymentsRepository } from '../transfer-payments.repository.js';
import {
  createTransferPaymentsService,
  type TransferOrdersPort,
} from '../transfer-payments.service.js';
import type { ProofStorage } from '../transfer-payments.storage.js';

const NOW = new Date('2026-12-12T15:00:00Z');
const MINUTE = 60_000;
const logger = createLogger({ level: 'silent' });
const jpeg = { data: Buffer.from('fake-jpeg'), mimeType: 'image/jpeg' };

function setup(
  options: {
    openOrders?: { id: string; orderNumber: number }[];
    instructions?: string | null;
    save?: ProofStorage['save'];
  } = {},
) {
  const repository = {
    findOpenOrders: vi.fn(async () => options.openOrders ?? [{ id: 'order-1', orderNumber: 128 }]),
    findDue: vi.fn(async () => ({
      toRemind: [{ id: 'order-2', orderNumber: 130, isTest: false, paymentDueAt: NOW }],
      toExpire: [{ id: 'order-3', orderNumber: 131, isTest: false, paymentDueAt: NOW }],
    })),
  } as unknown as TransferPaymentsRepository;
  const orders: TransferOrdersPort = {
    submitTransferProof: vi.fn(async () => ({
      status: 'submitted' as const,
      paymentId: 'pay-1',
      orderNumber: 128,
      amount: 33000,
    })),
    reviewTransferPayment: vi.fn(),
    setPaymentDue: vi.fn(async () => undefined),
    claimPaymentReminder: vi.fn(async () => true),
    cancelUnpaid: vi.fn(async () => true),
    releaseToKitchen: vi.fn(async () => undefined),
  };
  const storage: ProofStorage = {
    save: options.save ?? vi.fn(async () => 'key.jpg'),
    read: vi.fn(),
  };
  const notify = vi.fn(async () => undefined);
  const service = createTransferPaymentsService({
    repository,
    orders,
    storage,
    notify,
    getSettings: async () => ({
      paymentWindowMinutes: 60,
      transferInstructions:
        options.instructions === undefined ? 'Nequi 300 000 0000' : options.instructions,
    }),
    logger,
    now: () => NOW,
  });
  return { service, repository, orders, storage, notify };
}

const receive = (service: ReturnType<typeof setup>['service'], file = jpeg) =>
  service.receiveProof({ phone: '573000000000', isTest: false, download: async () => file });

describe('transfer payments: starting the window', () => {
  it('sends the instructions and a deadline one payment window away', async () => {
    const { service, orders } = setup();

    await expect(service.startForOrder({ id: 'order-1', isTest: false })).resolves.toEqual({
      instructions: 'Nequi 300 000 0000',
      dueAt: new Date(NOW.getTime() + 60 * MINUTE),
    });
    expect(orders.setPaymentDue).toHaveBeenCalledWith(
      'order-1',
      new Date(NOW.getTime() + 60 * MINUTE),
      false,
    );
  });

  it('leaves the order to the team when the Admin wrote no instructions', async () => {
    const { service, orders } = setup({ instructions: null });

    await expect(service.startForOrder({ id: 'order-1', isTest: false })).resolves.toBeNull();
    expect(orders.setPaymentDue).not.toHaveBeenCalled();
  });
});

describe('transfer payments: receiving a proof', () => {
  it('attaches the file to the only open order and thanks the customer', async () => {
    const { service, storage, orders } = setup();

    await expect(receive(service)).resolves.toEqual({
      status: 'received',
      orderNumber: 128,
      reply: TRANSFER_MESSAGES.proofReceived(128),
    });
    expect(storage.save).toHaveBeenCalledWith(jpeg.data, 'image/jpeg');
    expect(orders.submitTransferProof).toHaveBeenCalledWith({
      orderId: 'order-1',
      proofKey: 'key.jpg',
      scope: { isTest: false },
    });
  });

  it('sends the file to a person when there is no open order or more than one', async () => {
    for (const openOrders of [
      [],
      [
        { id: 'order-1', orderNumber: 128 },
        { id: 'order-2', orderNumber: 129 },
      ],
    ]) {
      const { service, storage } = setup({ openOrders });
      await expect(receive(service)).resolves.toMatchObject({ status: 'needs_person' });
      expect(storage.save).not.toHaveBeenCalled();
    }
  });

  it('refuses files that are not images or PDFs, empty or too large', async () => {
    const { service, storage } = setup();
    const files = [
      { data: Buffer.from('x'), mimeType: 'audio/ogg' },
      { data: Buffer.alloc(0), mimeType: 'application/pdf' },
      { data: Buffer.alloc(10 * 1024 * 1024 + 1), mimeType: 'image/png' },
    ];

    for (const file of files) {
      await expect(receive(service, file)).resolves.toMatchObject({ status: 'invalid_file' });
    }
    await expect(
      receive(service, { data: Buffer.from('%PDF'), mimeType: 'application/pdf; name=x' }),
    ).resolves.toMatchObject({ status: 'received' });
    expect(storage.save).toHaveBeenCalledTimes(1);
  });

  it('sends the file to a person when it cannot be stored', async () => {
    const { service } = setup({ save: vi.fn(async () => Promise.reject(new Error('down'))) });

    await expect(receive(service)).resolves.toMatchObject({ status: 'needs_person' });
  });
});

describe('transfer payments: staff review', () => {
  it('releases a fully paid order to the kitchen and tells the customer', async () => {
    const { service, orders, notify } = setup();
    vi.mocked(orders.reviewTransferPayment).mockResolvedValue({
      status: 'confirmed',
      orderId: 'order-1',
      orderNumber: 128,
      isFullyPaid: true,
      balance: 0,
    });

    await service.confirm({
      paymentId: 'pay-1',
      amount: 33000,
      reviewedById: 'user-1',
      scope: { isTest: false },
    });

    expect(orders.releaseToKitchen).toHaveBeenCalledWith('order-1');
    expect(notify).toHaveBeenCalledWith('order-1', TRANSFER_MESSAGES.confirmed(128));
  });

  it('asks for the rest after a partial confirmation, without releasing the order', async () => {
    const { service, orders, notify } = setup();
    vi.mocked(orders.reviewTransferPayment).mockResolvedValue({
      status: 'confirmed',
      orderId: 'order-1',
      orderNumber: 128,
      isFullyPaid: false,
      balance: 13000,
    });

    await service.confirm({
      paymentId: 'pay-1',
      amount: 20000,
      reviewedById: 'user-1',
      scope: { isTest: false },
    });

    expect(orders.releaseToKitchen).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(
      'order-1',
      TRANSFER_MESSAGES.partiallyConfirmed(128, 13000),
    );
  });

  it('gives a fresh window when a proof is rejected and says why', async () => {
    const { service, orders, notify } = setup();
    const newDueAt = new Date(NOW.getTime() + 60 * MINUTE);
    vi.mocked(orders.reviewTransferPayment).mockResolvedValue({
      status: 'rejected',
      orderId: 'order-1',
      orderNumber: 128,
    });

    await service.reject({
      paymentId: 'pay-1',
      reason: 'No vemos la transferencia en la cuenta.',
      reviewedById: 'user-1',
      scope: { isTest: false },
    });

    expect(orders.reviewTransferPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        decision: { kind: 'reject', reason: 'No vemos la transferencia en la cuenta.', newDueAt },
      }),
    );
    expect(notify).toHaveBeenCalledWith(
      'order-1',
      TRANSFER_MESSAGES.rejected(128, 'No vemos la transferencia en la cuenta.', newDueAt),
    );
  });

  it('keeps the review when the customer cannot be notified', async () => {
    const { service, orders, notify } = setup();
    vi.mocked(orders.reviewTransferPayment).mockResolvedValue({
      status: 'rejected',
      orderId: 'order-1',
      orderNumber: 128,
    });
    notify.mockRejectedValue(new Error('outside window'));

    await expect(
      service.reject({
        paymentId: 'pay-1',
        reason: 'Monto distinto',
        reviewedById: 'user-1',
        scope: { isTest: false },
      }),
    ).resolves.toMatchObject({ status: 'rejected' });
  });
});

describe('transfer payments: reminders and expiry', () => {
  it('reminds at half the window and cancels orders whose window ended', async () => {
    const { service, repository, orders, notify } = setup();

    await expect(service.runDueJob()).resolves.toEqual({ reminded: 1, expired: 1 });

    expect(repository.findDue).toHaveBeenCalledWith(NOW, new Date(NOW.getTime() + 30 * MINUTE));
    expect(notify).toHaveBeenCalledWith('order-2', TRANSFER_MESSAGES.reminder(130, NOW));
    expect(orders.cancelUnpaid).toHaveBeenCalledWith('order-3', false, EXPIRED_CANCEL_REASON);
    expect(notify).toHaveBeenCalledWith('order-3', TRANSFER_MESSAGES.expired(131));
  });

  it('sends nothing when another process claimed the reminder or the order changed', async () => {
    const { service, orders, notify } = setup();
    vi.mocked(orders.claimPaymentReminder).mockResolvedValue(false);
    vi.mocked(orders.cancelUnpaid).mockResolvedValue(false);

    await expect(service.runDueJob()).resolves.toEqual({ reminded: 0, expired: 0 });
    expect(notify).not.toHaveBeenCalled();
  });
});
