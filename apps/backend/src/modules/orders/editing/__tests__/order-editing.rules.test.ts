import { describe, expect, it } from 'vitest';

import {
  auditActionFor,
  buildAuditDiff,
  planPartialRefund,
  priceItems,
  resolveLogistics,
  resolvePaymentStatus,
  resolvePricing,
} from '../order-editing.rules.js';
import type { ConfirmedPayment, EditableOrder } from '../order-editing.types.js';

const SCHEDULED = new Date('2030-01-01T15:00:00.000Z');

/** Only the fields the rules read; the cast keeps the fixture short. */
function order(overrides: Partial<Record<string, unknown>> = {}): EditableOrder {
  return {
    id: 'order-1',
    status: 'PENDING',
    customerPhone: '+573001112233',
    deliveryMethod: 'PICKUP',
    deliveryAddress: null,
    deliveryNotes: null,
    deliveryFee: 0,
    scheduledFor: SCHEDULED,
    eventId: null,
    subtotal: 20000,
    discount: 0,
    discountReason: null,
    total: 20000,
    paidAt: null,
    items: [{ productId: 'p1', quantity: 2, product: { name: 'Galleta' } }],
    payments: [],
    ...overrides,
  } as unknown as EditableOrder;
}

const payment = (id: string, amount: number) =>
  ({ id, amount, method: 'CASH' }) as unknown as ConfirmedPayment;

describe('resolvePaymentStatus', () => {
  it('is UNPAID, PARTIALLY_PAID or PAID by what was paid', () => {
    expect(resolvePaymentStatus(100, 0)).toBe('UNPAID');
    expect(resolvePaymentStatus(100, 40)).toBe('PARTIALLY_PAID');
    expect(resolvePaymentStatus(100, 100)).toBe('PAID');
  });

  it('compares in cents, so float noise does not leave an order partly paid', () => {
    expect(resolvePaymentStatus(0.3, 0.1 + 0.2)).toBe('PAID');
  });
});

describe('resolveLogistics', () => {
  it('keeps every field that was not sent', () => {
    const result = resolveLogistics(order(), {});

    expect(result).toEqual({
      deliveryMethod: 'PICKUP',
      customerPhone: '+573001112233',
      deliveryAddress: null,
      deliveryNotes: null,
      deliveryFee: 0,
      scheduledFor: SCHEDULED,
      eventId: null,
    });
  });

  it('clears address, notes and fee when switching to pickup', () => {
    const current = order({
      deliveryMethod: 'DELIVERY',
      deliveryAddress: 'Calle 5 # 10-20 Cali',
      deliveryNotes: 'Portería',
      deliveryFee: 5000,
    });

    const result = resolveLogistics(current, { deliveryMethod: 'PICKUP' });

    expect(result).toMatchObject({ deliveryAddress: null, deliveryNotes: null, deliveryFee: 0 });
  });

  it('requires a phone and an address long enough for delivery', () => {
    expect(() =>
      resolveLogistics(order({ customerPhone: null }), {
        deliveryMethod: 'DELIVERY',
        deliveryAddress: 'Calle 5 # 10-20 Cali',
      }),
    ).toThrow('El teléfono del cliente es obligatorio para envíos a domicilio.');

    expect(() =>
      resolveLogistics(order(), { deliveryMethod: 'DELIVERY', deliveryAddress: 'Calle 5' }),
    ).toThrow('La dirección debe tener al menos 10 caracteres.');
  });
});

describe('priceItems', () => {
  it('prices each line with the current product price', () => {
    const prices = new Map([
      ['p1', 3500],
      ['p2', 1250.5],
    ]);

    const result = priceItems(
      [
        { productId: 'p1', quantity: 2 },
        { productId: 'p2', quantity: 3 },
      ],
      prices,
    );

    expect(result.items).toEqual([
      { productId: 'p1', quantity: 2, unitPrice: 3500, lineTotal: 7000 },
      { productId: 'p2', quantity: 3, unitPrice: 1250.5, lineTotal: 3751.5 },
    ]);
    expect(result.subtotal).toBe(10751.5);
  });

  it('rejects a product that is missing or inactive', () => {
    expect(() => priceItems([{ productId: 'gone', quantity: 1 }], new Map())).toThrow(
      'Uno o más productos no existen o están inactivos.',
    );
  });
});

describe('resolvePricing', () => {
  const current = { discount: 1000, discountReason: 'Cliente frecuente' };

  it('keeps the current discount and reason when they are not sent', () => {
    expect(resolvePricing(current, {}, 20000, 5000)).toEqual({
      currentDiscount: 1000,
      nextDiscount: 1000,
      nextDiscountReason: 'Cliente frecuente',
      nextTotal: 24000,
    });
  });

  it('drops the reason when the discount goes to zero', () => {
    expect(resolvePricing(current, { discount: 0 }, 20000, 0).nextDiscountReason).toBeNull();
  });

  it('rejects a discount above the subtotal and a total that is not positive', () => {
    expect(() => resolvePricing(current, { discount: 20001 }, 20000, 0)).toThrow(
      'El descuento no puede superar el subtotal del pedido.',
    );
    expect(() => resolvePricing(current, { discount: 20000 }, 20000, 0)).toThrow(
      'El total del pedido debe ser mayor a cero.',
    );
  });
});

describe('planPartialRefund', () => {
  const payments = [payment('newest', 5000), payment('older', 10000)];

  it('returns null when the new total still covers what was paid', () => {
    expect(planPartialRefund(payments, 15000, {})).toBeNull();
  });

  it('requires the refund to be confirmed with a method', () => {
    expect(() => planPartialRefund(payments, 12000, {})).toThrow(
      'El nuevo total no puede ser menor al monto ya pagado.',
    );
    expect(() => planPartialRefund(payments, 12000, { refundConfirmed: true })).toThrow();
  });

  it('consumes the newest payments first and shrinks the one only partly used', () => {
    const plan = planPartialRefund(payments, 8000, {
      refundConfirmed: true,
      refundMethod: 'CASH',
    });

    expect(plan).toEqual({
      deletePaymentIds: ['newest'],
      shrinkPayment: { id: 'older', nextAmount: 8000 },
      refundAmount: 7000,
      refundMethod: 'CASH',
    });
  });

  it('deletes a payment fully consumed by the refund without shrinking another', () => {
    const plan = planPartialRefund(payments, 10000, {
      refundConfirmed: true,
      refundMethod: 'BANK_TRANSFER',
    });

    expect(plan).toMatchObject({ deletePaymentIds: ['newest'], shrinkPayment: null });
  });
});

describe('buildAuditDiff and auditActionFor', () => {
  const unchangedPricing = {
    currentDiscount: 0,
    nextDiscount: 0,
    nextDiscountReason: null,
    nextTotal: 20000,
  };

  it('records nothing when nothing changed', () => {
    const current = order();
    const changes = buildAuditDiff(
      current,
      resolveLogistics(current, {}),
      null,
      unchangedPricing,
      null,
    );

    expect(changes).toEqual({});
  });

  it('a detail change is DETAILS_UPDATED', () => {
    const current = order();
    const later = new Date('2030-01-02T15:00:00.000Z');
    const changes = buildAuditDiff(
      current,
      resolveLogistics(current, { scheduledFor: later }),
      null,
      unchangedPricing,
      null,
    );

    expect(changes).toEqual({
      scheduledFor: { from: SCHEDULED.toISOString(), to: later.toISOString() },
    });
    expect(auditActionFor(changes)).toBe('DETAILS_UPDATED');
  });

  it('a change of items, discount or refund is ITEMS_UPDATED and lists the refund', () => {
    const current = order();
    const items = [{ productId: 'p1', quantity: 1, unitPrice: 10000, lineTotal: 10000 }];
    const changes = buildAuditDiff(
      current,
      resolveLogistics(current, {}),
      items,
      { ...unchangedPricing, nextTotal: 10000 },
      {
        deletePaymentIds: [],
        shrinkPayment: null,
        refundAmount: 2000,
        refundMethod: 'CASH',
      },
    );

    expect(changes.items).toEqual({
      from: [{ productId: 'p1', name: 'Galleta', quantity: 2 }],
      to: [{ productId: 'p1', quantity: 1 }],
    });
    expect(changes.total).toEqual({ from: 20000, to: 10000 });
    expect(changes.refund).toEqual({ from: null, to: { amount: 2000, method: 'CASH' } });
    expect(auditActionFor(changes)).toBe('ITEMS_UPDATED');
  });
});
