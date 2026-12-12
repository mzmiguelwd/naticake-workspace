import { describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../../shared/logger/create-logger.js';
import { EXPIRED_CANCEL_REASON, TRANSFER_MESSAGES } from '../transfer-payments.constants.js';
import type { TransferPaymentsRepository } from '../transfer-payments.repository.js';
import {
  createTransferPaymentsService,
  type TransferOrdersPort,
} from '../transfer-payments.service.js';
import type { WhatsAppMediaDownloader } from '../transfer-payments.types.js';

const NOW = new Date('2026-12-12T15:00:00Z');
const MINUTE = 60_000;
const logger = createLogger({ level: 'silent' });
const photo = { mediaId: 'MEDIA-1', mimeType: 'image/jpeg' };

function setup(
  options: {
    openOrders?: { id: string; orderNumber: number }[];
    instructions?: string | null;
    downloadMedia?: WhatsAppMediaDownloader;
  } = {},
) {
  const repository = {
    findOpenOrders: vi.fn(async () => options.openOrders ?? [{ id: 'order-1', orderNumber: 128 }]),
    findProofMediaId: vi.fn(async () => 'MEDIA-1'),
    listForSession: vi.fn(async () => []),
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
    confirmOrderTransfer: vi.fn(),
    rejectTransferProof: vi.fn(async () => ({
      status: 'rejected' as const,
      orderId: 'order-1',
      orderNumber: 128,
    })),
    setPaymentDue: vi.fn(async () => undefined),
    claimPaymentReminder: vi.fn(async () => true),
    cancelUnpaid: vi.fn(async () => true),
    releaseToKitchen: vi.fn(async () => undefined),
  };
  const notify = vi.fn(async () => undefined);
  const onFullyPaid = vi.fn(async () => undefined);
  const downloadMedia =
    options.downloadMedia === undefined
      ? vi.fn(async () => ({ data: Buffer.from('jpeg'), mimeType: 'image/jpeg' }))
      : options.downloadMedia;
  const service = createTransferPaymentsService({
    repository,
    orders,
    downloadMedia,
    notify,
    onFullyPaid,
    getSettings: async () => ({
      paymentWindowMinutes: 60,
      transferInstructions:
        options.instructions === undefined ? 'Nequi 300 000 0000' : options.instructions,
    }),
    logger,
    now: () => NOW,
  });
  return { service, repository, orders, notify, onFullyPaid };
}

const receive = (service: ReturnType<typeof setup>['service'], file = photo) =>
  service.receiveProof({ phone: '573000000000', isTest: false, file });

describe('transfer payments: starting the window', () => {
  it('sends the instructions and a deadline one payment window away', async () => {
    const { service, orders } = setup();
    const dueAt = new Date(NOW.getTime() + 60 * MINUTE);

    await expect(service.startForOrder({ id: 'order-1', isTest: false })).resolves.toEqual({
      instructions: 'Nequi 300 000 0000',
      dueAt,
    });
    expect(orders.setPaymentDue).toHaveBeenCalledWith('order-1', dueAt, false);
  });

  it('leaves the order to the team when the Admin wrote no instructions', async () => {
    const { service, orders } = setup({ instructions: null });

    await expect(service.startForOrder({ id: 'order-1', isTest: false })).resolves.toBeNull();
    expect(orders.setPaymentDue).not.toHaveBeenCalled();
  });
});

describe('transfer payments: receiving a proof', () => {
  it('records the WhatsApp file as the proof of the only open order, without downloading it', async () => {
    const { service, orders } = setup();

    await expect(receive(service)).resolves.toEqual({
      status: 'received',
      orderNumber: 128,
      reply: TRANSFER_MESSAGES.proofReceived(128),
    });
    expect(orders.submitTransferProof).toHaveBeenCalledWith({
      orderId: 'order-1',
      proofMediaId: 'MEDIA-1',
      scope: { isTest: false },
    });
  });

  it('leaves the choice to a person with no open order, several, or a file that is not a proof', async () => {
    const two = [
      { id: 'order-1', orderNumber: 128 },
      { id: 'order-2', orderNumber: 129 },
    ];
    for (const [openOrders, file] of [
      [[], photo],
      [two, photo],
      [undefined, { mediaId: 'M2', mimeType: 'audio/ogg' }],
    ] as const) {
      const { service, orders } = setup({ openOrders: openOrders ? [...openOrders] : undefined });
      await expect(receive(service, file)).resolves.toMatchObject({ status: 'needs_person' });
      expect(orders.submitTransferProof).not.toHaveBeenCalled();
    }
  });

  it('still answers and hands the chat to a person when the proof cannot be recorded', async () => {
    const { service, orders } = setup();
    vi.mocked(orders.submitTransferProof).mockRejectedValueOnce(new Error('database down'));

    await expect(receive(service)).resolves.toMatchObject({ status: 'needs_person' });
  });

  it('accepts PDFs even when WhatsApp adds parameters to the type', async () => {
    const { service } = setup();

    await expect(
      receive(service, { mediaId: 'M3', mimeType: 'application/pdf; name=recibo.pdf' }),
    ).resolves.toMatchObject({ status: 'received' });
  });
});

describe('transfer payments: opening a proof', () => {
  it('streams it from WhatsApp, and says when WhatsApp no longer has it', async () => {
    const { service } = setup();
    await expect(service.getProofFile('pay-1', { isTest: false })).resolves.toEqual({
      data: Buffer.from('jpeg'),
      mimeType: 'image/jpeg',
    });

    const expired = setup({ downloadMedia: vi.fn(async () => Promise.reject(new Error('gone'))) });
    await expect(expired.service.getProofFile('pay-1', { isTest: false })).rejects.toMatchObject({
      code: 'PROOF_UNAVAILABLE',
    });
  });
});

describe('transfer payments: staff review', () => {
  it('releases a fully paid order, tells the customer and hands the chat back', async () => {
    const { service, orders, notify, onFullyPaid } = setup();
    vi.mocked(orders.confirmOrderTransfer).mockResolvedValue({
      status: 'confirmed',
      orderId: 'order-1',
      orderNumber: 128,
      isFullyPaid: true,
      balance: 0,
    });

    await service.confirm({
      orderId: 'order-1',
      amount: 33000,
      reviewedById: 'user-1',
      scope: { isTest: false },
    });

    expect(orders.releaseToKitchen).toHaveBeenCalledWith('order-1');
    expect(notify).toHaveBeenCalledWith('order-1', TRANSFER_MESSAGES.confirmed(128));
    expect(onFullyPaid).toHaveBeenCalledWith('order-1');
  });

  it('asks for the rest after a partial payment, keeping the order and the chat', async () => {
    const { service, orders, notify, onFullyPaid } = setup();
    vi.mocked(orders.confirmOrderTransfer).mockResolvedValue({
      status: 'confirmed',
      orderId: 'order-1',
      orderNumber: 128,
      isFullyPaid: false,
      balance: 13000,
    });

    await service.confirm({
      orderId: 'order-1',
      amount: 20000,
      reviewedById: 'user-1',
      scope: { isTest: false },
    });

    expect(orders.releaseToKitchen).not.toHaveBeenCalled();
    expect(onFullyPaid).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(
      'order-1',
      TRANSFER_MESSAGES.partiallyConfirmed(128, 13000),
    );
  });

  it('gives a fresh window when a proof is rejected, and keeps it if WhatsApp fails', async () => {
    const { service, orders, notify } = setup();
    const newDueAt = new Date(NOW.getTime() + 60 * MINUTE);
    notify.mockRejectedValueOnce(new Error('outside window'));

    await expect(
      service.reject({ paymentId: 'pay-1', reason: 'Monto distinto', scope: { isTest: false } }),
    ).resolves.toMatchObject({ status: 'rejected' });
    expect(orders.rejectTransferProof).toHaveBeenCalledWith({
      paymentId: 'pay-1',
      reason: 'Monto distinto',
      newDueAt,
      scope: { isTest: false },
    });
    expect(notify).toHaveBeenCalledWith(
      'order-1',
      TRANSFER_MESSAGES.rejected(128, 'Monto distinto', newDueAt),
    );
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
