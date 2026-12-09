import { describe, expect, it } from 'vitest';

import {
  buildDayDateRange,
  buildQuickViewFilters,
  hasActiveListFilters,
} from '../components/orders-list/orders-list.utils';
import { ORDERS_LIST_MESSAGES } from '../components/orders-list/orders-list.constants';

describe('buildDayDateRange', () => {
  it('covers the whole local day', () => {
    const { scheduledFrom, scheduledTo } = buildDayDateRange('2026-12-09');
    const from = new Date(scheduledFrom);
    const to = new Date(scheduledTo);
    expect([from.getFullYear(), from.getMonth(), from.getDate(), from.getHours()]).toEqual([
      2026, 11, 9, 0,
    ]);
    expect(to.getTime() - from.getTime()).toBe(24 * 60 * 60 * 1000 - 1);
  });
});

describe('buildQuickViewFilters', () => {
  it('maps each view to its status and payment filters', () => {
    expect(buildQuickViewFilters('to_collect')).toMatchObject({
      paymentStatus: ['UNPAID', 'PARTIALLY_PAID'],
      page: 1,
    });
    expect(buildQuickViewFilters('to_deliver').status).toEqual([
      'PENDING',
      'IN_PREPARATION',
      'READY',
    ]);
    expect(buildQuickViewFilters('delivered').status).toEqual(['DELIVERED']);
    expect(buildQuickViewFilters('all')).toEqual({
      status: undefined,
      paymentStatus: undefined,
      page: 1,
    });
  });

  it('never shows cancelled orders as to collect or paid', () => {
    expect(buildQuickViewFilters('to_collect').status).not.toContain('CANCELLED');
    expect(buildQuickViewFilters('paid').status).not.toContain('CANCELLED');
  });
});

describe('hasActiveListFilters', () => {
  const base = { quickView: 'all' as const, selectedDate: '', search: '  ', filters: {} };

  it('is false with nothing applied, true with any filter', () => {
    expect(hasActiveListFilters(base)).toBe(false);
    expect(hasActiveListFilters({ ...base, search: '105' })).toBe(true);
    expect(hasActiveListFilters({ ...base, quickView: 'paid' })).toBe(true);
    expect(hasActiveListFilters({ ...base, filters: { deliveryMethod: 'PICKUP' } })).toBe(true);
  });
});

describe('ORDERS_LIST_MESSAGES.count', () => {
  it('says orders or results, singular or plural', () => {
    expect(ORDERS_LIST_MESSAGES.count(1, false)).toBe('1 pedido');
    expect(ORDERS_LIST_MESSAGES.count(3, true)).toBe('3 resultados');
  });
});
