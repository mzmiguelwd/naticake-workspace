import { describe, expect, it } from 'vitest';

import type { MenuProduct } from '../../catalog/catalog.types';
import type { ComboItem } from '../../combos/combos.types';
import { BULK_ENTRY_MESSAGES } from '../components/bulk-entry/bulk-entry.constants';
import {
  buildBulkOrderInput,
  bulkPayments,
  computeBulkTotals,
  selectBulkItems,
  validateBulkSubmission,
  validatePastRecordedAt,
} from '../components/bulk-entry/bulk-entry.utils';

const V = BULK_ENTRY_MESSAGES.validation;
const NOW = new Date('2026-12-09T15:00:00.000Z');
const product = (id: string, price: number) => ({ id, name: id, price }) as unknown as MenuProduct;
const combo = (id: string, discountAmount: number) =>
  ({ id, name: `Combo ${id}`, discountAmount }) as unknown as ComboItem;

const PRODUCTS = [product('a', 8000), product('b', 5000), product('c', 3000)];
const COMBOS = [combo('x', 2000), combo('y', 1000)];

describe('selectBulkItems', () => {
  it('keeps only products and combos with a positive quantity', () => {
    const selection = selectBulkItems(PRODUCTS, { a: 2, b: 0 }, COMBOS, { y: 1 });
    expect(selection.items.map((item) => item.product.id)).toEqual(['a']);
    expect(selection.combos.map((item) => item.combo.id)).toEqual(['y']);
  });
});

describe('computeBulkTotals', () => {
  it('adds products, subtracts combos and manual discounts', () => {
    const selection = selectBulkItems(PRODUCTS, { a: 2, b: 1 }, COMBOS, { x: 1 });
    const totals = computeBulkTotals(selection, [{ amount: 500, reason: 'Cliente frecuente' }]);
    expect(totals).toMatchObject({
      units: 3,
      subtotal: 21000,
      combosDiscount: 2000,
      remainingSubtotal: 19000,
      discount: 2500,
      total: 18500,
      discountReason: '1× Combo x · Cliente frecuente',
    });
  });

  it('never returns a negative total', () => {
    const selection = selectBulkItems(PRODUCTS, { c: 1 }, COMBOS, { x: 2 });
    expect(computeBulkTotals(selection, []).total).toBe(0);
  });

  it('caps the stored reason at 200 characters', () => {
    const selection = selectBulkItems(PRODUCTS, { a: 1 }, [], {});
    const totals = computeBulkTotals(selection, [{ amount: 100, reason: 'r'.repeat(300) }]);
    expect(totals.discountReason).toHaveLength(200);
  });
});

describe('validatePastRecordedAt', () => {
  const now = NOW.getTime();
  it('accepts a date in the past year', () => {
    expect(validatePastRecordedAt('2026-12-01T10:00', now)).toBeNull();
  });
  it('rejects invalid, future and too old dates', () => {
    expect(validatePastRecordedAt('', now)).toBe(V.invalidDate);
    expect(validatePastRecordedAt('2026-12-10T10:00:00.000Z', now)).toBe(V.futureDate);
    expect(validatePastRecordedAt('2025-12-01T10:00:00.000Z', now)).toBe(V.tooOld(365));
  });
});

describe('validateBulkSubmission', () => {
  const base = {
    itemCount: 1,
    safeDiscount: 0,
    subtotal: 10000,
    discountReason: '',
    total: 10000,
    totalPaid: 10000,
  };
  it('passes a valid submission', () => {
    expect(validateBulkSubmission(base)).toBeNull();
  });
  it('reports each rule in order', () => {
    expect(validateBulkSubmission({ ...base, itemCount: 0 })).toBe(V.noItems);
    expect(validateBulkSubmission({ ...base, safeDiscount: 20000 })).toBe(V.discountAboveSubtotal);
    expect(validateBulkSubmission({ ...base, safeDiscount: 100 })).toBe(V.discountReason);
    expect(validateBulkSubmission({ ...base, total: 0 })).toBe(V.totalNotPositive);
    expect(validateBulkSubmission({ ...base, totalPaid: 9999.5 })).toBe(V.paymentsMismatch);
  });
});

describe('bulkPayments', () => {
  it('sends nothing when unpaid and the whole total when no split was given', () => {
    expect(bulkPayments([], 5000, true)).toEqual([]);
    expect(bulkPayments([], 5000, false)).toEqual([{ method: 'UNSPECIFIED', amount: 5000 }]);
  });
});

describe('buildBulkOrderInput', () => {
  const selection = selectBulkItems(PRODUCTS, { a: 2 }, COMBOS, { y: 1 });

  it('records a delivered pickup sale at the current time', () => {
    const input = buildBulkOrderInput({
      selection,
      eventId: '',
      notes: '  ',
      discounts: [],
      recordedAt: '',
      payments: [{ method: 'CASH', amount: 15000 }],
      now: NOW,
    });
    expect(input).toEqual({
      items: [{ productId: 'a', quantity: 2 }],
      combos: [{ comboId: 'y', quantity: 1 }],
      eventId: undefined,
      deliveryMethod: 'PICKUP',
      deliveryNotes: undefined,
      scheduledFor: NOW.toISOString(),
      initialStatus: 'DELIVERED',
      isBulkEntry: true,
      initialPayments: [{ method: 'CASH', amount: 15000 }],
    });
  });

  it('uses the past date for both schedule and record time', () => {
    const input = buildBulkOrderInput({
      selection,
      eventId: 'ev1',
      notes: 'Feria',
      discounts: [],
      recordedAt: '2026-12-01T10:00:00.000Z',
      payments: [],
      now: NOW,
    });
    expect(input.scheduledFor).toBe('2026-12-01T10:00:00.000Z');
    expect(input.recordedAt).toBe('2026-12-01T10:00:00.000Z');
    expect(input.eventId).toBe('ev1');
    expect(input).not.toHaveProperty('initialPayments');
  });
});
