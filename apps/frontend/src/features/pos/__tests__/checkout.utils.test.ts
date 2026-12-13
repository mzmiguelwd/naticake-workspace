import { describe, expect, it } from 'vitest';

import type { CheckoutValues } from '../components/checkout/checkout.types';
import {
  buildCreateOrderInput,
  computeCheckoutTotals,
  validateCheckout,
} from '../components/checkout/checkout.utils';

const NOW = new Date('2026-12-09T15:00:00.000Z');
const ITEMS = [{ productId: 'p1', name: 'Galleta', quantity: 2, prepTimeMinutes: 20 }];

function values(overrides: Partial<CheckoutValues> = {}): CheckoutValues {
  return {
    customerPhone: '',
    customerName: '',
    eventId: '',
    selectedCombos: [],
    discounts: [],
    deliveryMethod: 'PICKUP',
    deliveryAddress: '',
    deliveryNotes: '',
    deliveryFee: '',
    scheduleMode: 'now',
    scheduledFor: '',
    initialStatus: 'DELIVERED',
    payments: [],
    isUnpaid: false,
    ...overrides,
  };
}

describe('computeCheckoutTotals', () => {
  it('caps the discount at the subtotal and adds the fee only for delivery', () => {
    const totals = computeCheckoutTotals(20000, {
      selectedCombos: [{ comboId: 'c1', name: 'Combo', unitDiscount: 2000, quantity: 2 }],
      discounts: [{ reason: 'Cortesía', amount: 1000 }],
      deliveryMethod: 'DELIVERY',
      deliveryFee: '5000',
    });

    expect(totals).toEqual({
      combosDiscount: 4000,
      manualDiscount: 1000,
      totalDiscount: 5000,
      deliveryFee: 5000,
      total: 20000,
    });
    expect(
      computeCheckoutTotals(3000, { ...values(), discounts: [{ reason: 'x', amount: 5000 }] })
        .totalDiscount,
    ).toBe(3000);
  });
});

describe('validateCheckout', () => {
  it('asks for phone, address and fee on delivery', () => {
    const errors = validateCheckout(values({ deliveryMethod: 'DELIVERY' }), 20000, NOW.getTime());

    expect(Object.keys(errors).sort()).toEqual(['customerPhone', 'deliveryAddress', 'deliveryFee']);
  });

  it('rejects a discount above the subtotal', () => {
    const errors = validateCheckout(
      values({ discounts: [{ reason: 'Cortesía', amount: 25000 }] }),
      20000,
      NOW.getTime(),
    );

    expect(errors.discount).toBeDefined();
  });

  it('keeps past sales in the past and scheduled orders within 30 days', () => {
    const tomorrow = new Date(NOW.getTime() + 24 * 3_600_000).toISOString();
    const inTwoMonths = new Date(NOW.getTime() + 60 * 24 * 3_600_000).toISOString();

    expect(
      validateCheckout(values({ scheduleMode: 'past', scheduledFor: tomorrow }), 1, NOW.getTime())
        .scheduledFor,
    ).toBeDefined();
    expect(
      validateCheckout(
        values({ scheduleMode: 'future', scheduledFor: inTwoMonths }),
        1,
        NOW.getTime(),
      ).scheduledFor,
    ).toBeDefined();
    expect(
      validateCheckout(
        values({ scheduleMode: 'future', scheduledFor: tomorrow }),
        1,
        NOW.getTime(),
      ),
    ).toEqual({});
  });
});

describe('buildCreateOrderInput', () => {
  it('sends a pickup sale paid in full with an unspecified method by default', () => {
    const input = buildCreateOrderInput(values({ customerPhone: '+57' }), ITEMS, 20000, NOW);

    expect(input).toEqual({
      items: [{ productId: 'p1', quantity: 2 }],
      deliveryMethod: 'PICKUP',
      scheduledFor: NOW.toISOString(),
      initialStatus: 'DELIVERED',
      initialPayments: [{ method: 'UNSPECIFIED', amount: 20000 }],
    });
  });

  it('records a past sale at its date and leaves an unpaid order without payments', () => {
    const when = '2026-12-08T10:30';
    const input = buildCreateOrderInput(
      values({ scheduleMode: 'past', scheduledFor: when, isUnpaid: true }),
      ITEMS,
      20000,
      NOW,
    );

    expect(input.recordedAt).toBe(new Date(when).toISOString());
    expect(input.scheduledFor).toBe(new Date(when).toISOString());
    expect(input).not.toHaveProperty('initialPayments');
  });

  it('includes delivery fields, combos and the customer only when given', () => {
    const input = buildCreateOrderInput(
      values({
        customerPhone: '+573001234567',
        customerName: ' Ana ',
        deliveryMethod: 'DELIVERY',
        deliveryAddress: ' Calle 5 # 10-20 ',
        deliveryFee: '5000',
        selectedCombos: [{ comboId: 'c1', name: 'Combo', unitDiscount: 2000, quantity: 1 }],
        initialStatus: 'PENDING',
      }),
      ITEMS,
      23000,
      NOW,
    );

    expect(input).toMatchObject({
      customerPhone: '+573001234567',
      customerName: 'Ana',
      deliveryAddress: 'Calle 5 # 10-20',
      deliveryFee: 5000,
      combos: [{ comboId: 'c1', quantity: 1 }],
    });
    expect(input.deliveryNotes).toBeUndefined();
  });
});
