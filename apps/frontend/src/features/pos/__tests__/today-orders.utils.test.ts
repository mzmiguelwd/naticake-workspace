import { describe, expect, it } from 'vitest';

import {
  countTodayFilters,
  filterAndSortTodayOrders,
  todayOrderActions,
} from '../components/today-orders/today-orders.utils';
import type { OrderListItem } from '../../orders/orders.types';

function order(overrides: Partial<OrderListItem> = {}): OrderListItem {
  return {
    id: 'o1',
    orderNumber: 1,
    eventId: null,
    customerPhone: null,
    customerName: null,
    status: 'PENDING',
    paymentStatus: 'UNPAID',
    isTest: false,
    source: 'POS',
    deliveryMethod: 'PICKUP',
    deliveryAddress: null,
    deliveryNotes: null,
    scheduledFor: '2026-12-09T15:00:00.000Z',
    createdAt: '2026-12-09T14:00:00.000Z',
    readyAt: null,
    deliveredAt: null,
    readyNotifiedAt: null,
    items: [],
    total: 10000,
    paidAmount: 0,
    ...overrides,
  };
}

const ALL_PERMISSIONS = {
  canViewFinancials: true,
  canConfirmPayments: true,
  canDeliverOrders: true,
  canAdvanceOrders: true,
};

describe('countTodayFilters', () => {
  it('counts pending, to collect, to deliver and completed orders', () => {
    const counts = countTodayFilters([
      order({ id: 'a' }),
      order({ id: 'b', status: 'DELIVERED', paidAmount: 10000 }),
      order({ id: 'c', status: 'DELIVERED', paidAmount: 4000 }),
      order({ id: 'd', status: 'CANCELLED' }),
    ]);

    expect(counts).toEqual({ ALL: 4, PENDING: 2, UNPAID: 2, UNDELIVERED: 1, COMPLETED: 1 });
  });
});

describe('todayOrderActions', () => {
  it('offers the next kitchen step, collecting and delivering', () => {
    expect(todayOrderActions(order(), ALL_PERMISSIONS)).toMatchObject({
      canStart: true,
      canMarkReady: false,
      canPay: true,
      canDeliver: true,
    });
    expect(todayOrderActions(order({ status: 'IN_PREPARATION' }), ALL_PERMISSIONS)).toMatchObject({
      canStart: false,
      canMarkReady: true,
    });
  });

  it('offers the WhatsApp notice once, and shows it was sent afterwards', () => {
    const ready = order({ status: 'READY', source: 'WHATSAPP', paidAmount: 10000 });

    expect(todayOrderActions(ready, ALL_PERMISSIONS)).toMatchObject({
      canNotify: true,
      wasNotified: false,
    });
    expect(
      todayOrderActions({ ...ready, readyNotifiedAt: '2026-12-09T15:10:00.000Z' }, ALL_PERMISSIONS),
    ).toMatchObject({ canNotify: false, wasNotified: true });
  });

  it('returns null when the user can do nothing with the order', () => {
    const none = {
      canViewFinancials: false,
      canConfirmPayments: false,
      canDeliverOrders: false,
      canAdvanceOrders: false,
    };

    expect(todayOrderActions(order(), none)).toBeNull();
    expect(todayOrderActions(order({ status: 'CANCELLED' }), ALL_PERMISSIONS)).toBeNull();
  });
});

describe('filterAndSortTodayOrders', () => {
  it('finds by order number, name or phone and puts active orders first', () => {
    const orders = [
      order({ id: 'done', orderNumber: 12, status: 'DELIVERED', customerName: 'Ana' }),
      order({ id: 'open', orderNumber: 7, customerPhone: '+573001234567' }),
    ];

    expect(filterAndSortTodayOrders(orders, '').map((o) => o.id)).toEqual(['open', 'done']);
    expect(filterAndSortTodayOrders(orders, 'ana').map((o) => o.id)).toEqual(['done']);
    expect(filterAndSortTodayOrders(orders, '#7').map((o) => o.id)).toEqual(['open']);
    expect(filterAndSortTodayOrders(orders, '300123').map((o) => o.id)).toEqual(['open']);
  });
});
