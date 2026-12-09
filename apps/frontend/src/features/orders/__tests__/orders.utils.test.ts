import { describe, expect, it } from 'vitest';

import { ORDER_CUSTOMER_FALLBACK, READY_NOTIFICATION_GRACE_MS } from '../orders.constants';
import type { OrderPayment, OrderStatusChange } from '../orders.types';
import {
  backdatedEntryAt,
  confirmedPaidOf,
  isOverdueNotification,
  orderBalance,
  orderCustomerLabel,
  orderDetailActions,
} from '../orders.utils';

const MINUTE = 60_000;
const scheduled = new Date('2026-12-08T20:00:00.000Z'); // 3:00 p. m. in Bogota

const order = (overrides: Partial<Parameters<typeof isOverdueNotification>[0]> = {}) => ({
  source: 'WHATSAPP' as const,
  readyAt: new Date(scheduled.getTime() - 60 * MINUTE).toISOString(), // ready at 2:00 p. m.
  readyNotifiedAt: null,
  scheduledFor: scheduled.toISOString(),
  ...overrides,
});

describe('isOverdueNotification', () => {
  it('does not flag an order ready early until the delivery time is close', () => {
    const at = (offsetMs: number) => scheduled.getTime() + offsetMs;

    expect(isOverdueNotification(order(), at(-30 * MINUTE))).toBe(false);
    expect(isOverdueNotification(order(), at(-READY_NOTIFICATION_GRACE_MS - MINUTE))).toBe(false);
    expect(isOverdueNotification(order(), at(-READY_NOTIFICATION_GRACE_MS + 1))).toBe(true);
  });

  it('flags an order ready late once it has waited the grace period', () => {
    const readyLate = order({ readyAt: new Date(scheduled.getTime() + 10 * MINUTE).toISOString() });
    const readyTime = scheduled.getTime() + 10 * MINUTE;

    expect(isOverdueNotification(readyLate, readyTime + MINUTE)).toBe(false);
    expect(isOverdueNotification(readyLate, readyTime + READY_NOTIFICATION_GRACE_MS + 1)).toBe(
      true,
    );
  });

  it('never flags notified, not-ready or non-WhatsApp orders', () => {
    const late = scheduled.getTime() + 60 * MINUTE;

    expect(isOverdueNotification(order({ readyNotifiedAt: scheduled.toISOString() }), late)).toBe(
      false,
    );
    expect(isOverdueNotification(order({ readyAt: null }), late)).toBe(false);
    expect(isOverdueNotification(order({ source: 'POS' }), late)).toBe(false);
  });
});

describe('orderCustomerLabel', () => {
  it('prefers the name and falls back by kind of sale', () => {
    expect(orderCustomerLabel({ customerName: 'Ana', isBulkEntry: true })).toBe('Ana');
    expect(orderCustomerLabel({ customerName: null, isBulkEntry: true })).toBe(
      ORDER_CUSTOMER_FALLBACK.bulk,
    );
    expect(orderCustomerLabel({ customerName: null, isBulkEntry: false })).toBe(
      ORDER_CUSTOMER_FALLBACK.counter,
    );
  });
});

describe('orderBalance', () => {
  it('is never negative and rounds to cents', () => {
    expect(orderBalance(10000, 4000)).toBe(6000);
    expect(orderBalance(10000, 12000)).toBe(0);
    expect(orderBalance(0.3, 0.1)).toBe(0.2);
    expect(orderBalance(undefined, undefined)).toBe(0);
  });
});

describe('confirmedPaidOf', () => {
  const payment = (status: OrderPayment['status'], amount: number) =>
    ({ status, amount }) as OrderPayment;

  it('adds only confirmed payments', () => {
    expect(
      confirmedPaidOf([
        payment('CONFIRMED', 5000),
        payment('PENDING', 2000),
        payment('REFUNDED', 1000),
        payment('CONFIRMED', 3000),
      ]),
    ).toBe(8000);
    expect(confirmedPaidOf(undefined)).toBe(0);
  });
});

describe('backdatedEntryAt', () => {
  const created = (createdAt: string) =>
    [{ fromStatus: null, createdAt } as OrderStatusChange] as OrderStatusChange[];

  it('returns the entry time only when it is far from the sale date', () => {
    const order = { createdAt: '2026-12-01T10:00:00.000Z' };
    expect(
      backdatedEntryAt({ ...order, statusHistory: created('2026-12-01T10:03:00.000Z') }),
    ).toBeNull();
    expect(backdatedEntryAt({ ...order, statusHistory: created('2026-12-09T15:00:00.000Z') })).toBe(
      '2026-12-09T15:00:00.000Z',
    );
    expect(backdatedEntryAt({ ...order, statusHistory: [] })).toBeNull();
  });
});

describe('orderDetailActions', () => {
  const all = {
    viewFinancials: true,
    confirmPayments: true,
    deliver: true,
    edit: true,
    cancel: true,
  };

  it('offers everything on an open unpaid order', () => {
    expect(orderDetailActions({ status: 'READY', paymentStatus: 'UNPAID' }, 5000, all)).toEqual({
      canPay: true,
      canDeliver: true,
      canEdit: true,
      canCancel: true,
    });
  });

  it('offers nothing on a cancelled order', () => {
    expect(
      Object.values(
        orderDetailActions({ status: 'CANCELLED', paymentStatus: 'UNPAID' }, 5000, all),
      ),
    ).toEqual([false, false, false, false]);
  });

  it('edits a delivered order only when allowed', () => {
    const delivered = { status: 'DELIVERED', paymentStatus: 'PAID' } as const;
    expect(orderDetailActions(delivered, 0, all)).toMatchObject({
      canPay: false,
      canDeliver: false,
      canEdit: false,
    });
    expect(orderDetailActions(delivered, 0, all, true).canEdit).toBe(true);
  });

  it('needs both money permissions to collect', () => {
    const order = { status: 'PENDING', paymentStatus: 'PARTIALLY_PAID' } as const;
    expect(orderDetailActions(order, 100, { ...all, viewFinancials: false }).canPay).toBe(false);
    expect(orderDetailActions(order, 100, { ...all, confirmPayments: false }).canPay).toBe(false);
  });
});
