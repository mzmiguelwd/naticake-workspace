import { describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../../shared/logger/create-logger.js';
import { EXPIRED_CANCEL_REASON, PAYMENT_MESSAGES } from '../online-payments.constants.js';
import type { OnlinePaymentsRepository, StoredPaymentLink } from '../online-payments.repository.js';
import { createOnlinePaymentsService } from '../online-payments.service.js';
import type { GatewayTransaction, OrdersPort, PaymentGateway } from '../online-payments.types.js';

const NOW = new Date('2026-12-07T18:00:00Z');
const logger = createLogger({ level: 'silent' });

const link: StoredPaymentLink = {
  id: 'link-1',
  orderId: 'order-1',
  providerLinkId: 'LINK1',
  amount: 16000,
  status: 'ACTIVE',
  expiresAt: NOW,
  isTest: true,
};

const approved: GatewayTransaction = {
  id: 'tx-1',
  status: 'APPROVED',
  amountInCents: 1600000,
  paymentLinkId: 'LINK1',
};

function setup(
  options: {
    transaction?: GatewayTransaction | null;
    link?: StoredPaymentLink | null;
    record?: Awaited<ReturnType<OrdersPort['recordGatewayPayment']>>;
    testOrdersOnly?: boolean;
  } = {},
) {
  const gateway: PaymentGateway = {
    name: 'fake',
    createPaymentLink: vi.fn(async () => ({
      providerLinkId: 'LINK1',
      url: 'https://pay.test/LINK1',
    })),
    getTransaction: vi.fn(async () =>
      options.transaction === undefined ? approved : options.transaction,
    ),
  };
  const repository = {
    findOrderForPayment: vi.fn(async () => ({
      id: 'order-1',
      orderNumber: 128,
      total: 16000,
      isTest: true,
      status: 'PENDING' as const,
      paymentStatus: 'UNPAID' as const,
    })),
    createLink: vi.fn(async () => link),
    findByProviderLinkId: vi.fn(async () => (options.link === undefined ? link : options.link)),
    markPaid: vi.fn(async () => undefined),
    expireDue: vi.fn(async () => [link]),
  } as unknown as OnlinePaymentsRepository;
  const orders: OrdersPort = {
    recordGatewayPayment: vi.fn(async () => options.record ?? 'recorded'),
    releaseToKitchen: vi.fn(async () => undefined),
    cancelUnpaid: vi.fn(async () => true),
  };
  const notify = vi.fn(async () => undefined);
  const service = createOnlinePaymentsService({
    gateway,
    repository,
    orders,
    notify,
    getLinkTtlMinutes: async () => 60,
    testOrdersOnly: options.testOrdersOnly,
    logger,
    now: () => NOW,
  });
  return { service, gateway, repository, orders, notify };
}

describe('createForOrder', () => {
  it('creates a link for the exact total with the configured expiration', async () => {
    const { service, gateway, repository } = setup();

    const result = await service.createForOrder('order-1');

    expect(gateway.createPaymentLink).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: 'order-1', orderNumber: 128, amountInCents: 1600000 }),
    );
    expect(repository.createLink).toHaveBeenCalledWith(
      expect.objectContaining({ providerLinkId: 'LINK1', amount: 16000, isTest: true }),
    );
    expect(result).toEqual({
      paymentUrl: 'https://pay.test/LINK1',
      expiresAt: new Date('2026-12-07T19:00:00Z'),
    });
  });
});

describe('test-orders checkout (TEST_PAYMENT_GATEWAY)', () => {
  it('never creates a link for a real order', async () => {
    const { service, repository, gateway } = setup({ testOrdersOnly: true });
    vi.mocked(repository.findOrderForPayment).mockResolvedValueOnce({
      id: 'order-1',
      orderNumber: 128,
      total: 16000,
      isTest: false,
      status: 'PENDING',
      paymentStatus: 'UNPAID',
    });

    await expect(service.createForOrder('order-1')).rejects.toThrow(/test orders/);
    expect(gateway.createPaymentLink).not.toHaveBeenCalled();
  });

  it('never settles a real order, even with an approved transaction', async () => {
    const { service, orders } = setup({ testOrdersOnly: true, link: { ...link, isTest: false } });

    await expect(service.handleTransaction('tx-1')).resolves.toBe('ignored');
    expect(orders.recordGatewayPayment).not.toHaveBeenCalled();
  });

  it('works as usual for test orders', async () => {
    const { service } = setup({ testOrdersOnly: true });

    await expect(service.handleTransaction('tx-1')).resolves.toBe('confirmed');
  });
});

describe('handleTransaction', () => {
  it('records the payment, marks the link, releases the order to the kitchen and notifies', async () => {
    const { service, orders, repository, notify } = setup();

    await expect(service.handleTransaction('tx-1')).resolves.toBe('confirmed');

    expect(orders.recordGatewayPayment).toHaveBeenCalledWith({
      orderId: 'order-1',
      amount: 16000,
      transactionId: 'tx-1',
      isTest: true,
    });
    expect(repository.markPaid).toHaveBeenCalledWith('link-1', 'tx-1', NOW);
    expect(orders.releaseToKitchen).toHaveBeenCalledWith('order-1');
    expect(notify).toHaveBeenCalledWith('order-1', PAYMENT_MESSAGES.approved(128, 16000));
  });

  it('re-reads the transaction from the gateway and ignores non-approved ones', async () => {
    const { service, orders } = setup({ transaction: { ...approved, status: 'DECLINED' } });

    await expect(service.handleTransaction('tx-1')).resolves.toBe('ignored');
    expect(orders.recordGatewayPayment).not.toHaveBeenCalled();
  });

  it('ignores transactions the gateway does not know', async () => {
    const { service, orders } = setup({ transaction: null });

    await expect(service.handleTransaction('forged')).resolves.toBe('ignored');
    expect(orders.recordGatewayPayment).not.toHaveBeenCalled();
  });

  it('never records a payment whose amount differs from the link', async () => {
    const { service, orders } = setup({ transaction: { ...approved, amountInCents: 100 } });

    await expect(service.handleTransaction('tx-1')).resolves.toBe('ignored');
    expect(orders.recordGatewayPayment).not.toHaveBeenCalled();
  });

  it('is idempotent for links already paid', async () => {
    const { service, orders } = setup({ link: { ...link, status: 'PAID' } });

    await expect(service.handleTransaction('tx-1')).resolves.toBe('ignored');
    expect(orders.recordGatewayPayment).not.toHaveBeenCalled();
  });

  it('does not notify twice when the order was already paid', async () => {
    const { service, notify, repository } = setup({ record: 'already_paid' });

    await expect(service.handleTransaction('tx-1')).resolves.toBe('ignored');
    expect(repository.markPaid).toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it('flags payments that arrive for a cancelled order without releasing it', async () => {
    const { service, orders } = setup({ record: 'cancelled' });

    await expect(service.handleTransaction('tx-1')).resolves.toBe('ignored');
    expect(orders.releaseToKitchen).not.toHaveBeenCalled();
  });
});

describe('expireOverdueLinks', () => {
  it('cancels the unpaid order and tells the customer', async () => {
    const { service, orders, notify } = setup();

    await expect(service.expireOverdueLinks()).resolves.toBe(1);
    expect(orders.cancelUnpaid).toHaveBeenCalledWith('order-1', true, EXPIRED_CANCEL_REASON);
    expect(notify).toHaveBeenCalledWith('order-1', PAYMENT_MESSAGES.expired(128));
  });

  it('keeps orders that were paid meanwhile', async () => {
    const { service, orders, repository } = setup();
    vi.mocked(repository.findOrderForPayment).mockResolvedValue({
      id: 'order-1',
      orderNumber: 128,
      total: 16000,
      isTest: true,
      status: 'PENDING',
      paymentStatus: 'PAID',
    });

    await service.expireOverdueLinks();
    expect(orders.cancelUnpaid).not.toHaveBeenCalled();
  });
});

it('keeps the cancellation reason within the 5-200 character rule', () => {
  expect(EXPIRED_CANCEL_REASON.length).toBeGreaterThanOrEqual(5);
  expect(EXPIRED_CANCEL_REASON.length).toBeLessThanOrEqual(200);
});
