import { describe, expect, it } from 'vitest';

import {
  buildUpdateOrderInput,
  computeEditTotals,
  type EditOrderValues,
  initialEditValues,
  validateEditOrder,
} from '../order-form/edit-order.utils';
import { ORDER_FORM_MESSAGES } from '../order-form/order-form.constants';
import type { OrderDetail, OrderPayment } from '../orders.types';

const V = ORDER_FORM_MESSAGES.validation;

const ORDER = {
  id: 'o1',
  customerPhone: null,
  customerName: null,
  deliveryMethod: 'PICKUP',
  deliveryAddress: null,
  deliveryNotes: null,
  deliveryFee: 0,
  discount: 2000,
  discountReason: null,
  total: 18000,
  eventId: null,
  scheduledFor: '2026-12-09T20:00:00.000Z',
  items: [],
  payments: [{ status: 'CONFIRMED', amount: 15000 } as OrderPayment],
} as unknown as OrderDetail;

function values(overrides: Partial<EditOrderValues> = {}): EditOrderValues {
  return { ...initialEditValues(ORDER), ...overrides };
}

describe('initialEditValues', () => {
  it('turns the saved discount into one line and keeps the reason fallback', () => {
    expect(initialEditValues(ORDER).discounts).toEqual([
      { reason: ORDER_FORM_MESSAGES.discounts.fallbackReason, amount: 2000 },
    ]);
    expect(initialEditValues(ORDER).deliveryFee).toBe('');
  });
});

describe('computeEditTotals', () => {
  it('adds the fee only for delivery and compares with what was paid', () => {
    const delivery = computeEditTotals(
      ORDER,
      values({ deliveryMethod: 'DELIVERY', deliveryFee: '3000' }),
      20000,
    );
    expect(delivery).toMatchObject({ deliveryFee: 3000, nextTotal: 21000, isBelowPaid: false });

    const pickup = computeEditTotals(ORDER, values({ deliveryFee: '3000' }), 10000);
    expect(pickup).toMatchObject({
      deliveryFee: 0,
      nextTotal: 8000,
      confirmedPaid: 15000,
      isBelowPaid: true,
      refundAmount: 7000,
    });
  });
});

describe('validateEditOrder', () => {
  it('requires a phone, address and fee for delivery', () => {
    const v = values({ deliveryMethod: 'DELIVERY', deliveryAddress: 'Cra 1', deliveryFee: '' });
    const errors = validateEditOrder(v, computeEditTotals(ORDER, v, 20000), true);
    expect(errors).toMatchObject({
      customerPhone: V.phoneRequired,
      deliveryAddress: V.addressTooShort,
      deliveryFee: V.feeRequired,
    });
  });

  it('rejects a discount above the subtotal only when money is shown', () => {
    const v = values({ discounts: [{ reason: 'Cortesía', amount: 50000 }] });
    const totals = computeEditTotals(ORDER, v, 20000);
    expect(validateEditOrder(v, totals, true).discount).toBe(V.discountAboveSubtotal);
    expect(validateEditOrder(v, totals, false).discount).toBeUndefined();
  });
});

describe('buildUpdateOrderInput', () => {
  it('sends the refund only when the total falls below what was paid', () => {
    const v = values({ reason: '  ' });
    const totals = computeEditTotals(ORDER, v, 10000);
    const input = buildUpdateOrderInput({
      values: v,
      totals,
      items: [{ productId: 'p1', quantity: 1 }],
      hasFinancials: true,
      eventChanged: false,
      refundMethod: 'CASH',
    });

    expect(input).toMatchObject({
      customerPhone: null,
      deliveryAddress: null,
      deliveryFee: 0,
      discount: 2000,
      refundConfirmed: true,
      refundMethod: 'CASH',
      reason: null,
    });
    expect(input).not.toHaveProperty('eventId');
  });

  it('clears the event when it changed to none', () => {
    const v = values();
    const input = buildUpdateOrderInput({
      values: v,
      totals: computeEditTotals(ORDER, v, 30000),
      items: [],
      hasFinancials: false,
      eventChanged: true,
      refundMethod: 'CASH',
    });
    expect(input.eventId).toBeNull();
    expect(input).not.toHaveProperty('discount');
    expect(input).not.toHaveProperty('refundConfirmed');
  });
});
