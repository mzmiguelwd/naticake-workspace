import { describe, expect, it } from 'vitest';

import {
  buildTimeline,
  summarizeAuditChanges,
} from '../components/order-detail/order-detail.utils';
import { ORDER_DETAIL_MESSAGES } from '../orders.constants';
import type { OrderAuditLog, OrderStatusChange } from '../orders.types';

describe('buildTimeline', () => {
  it('merges status changes and edits, oldest first', () => {
    const status = [
      { id: 's1', createdAt: '2026-12-09T10:00:00.000Z' },
      { id: 's2', createdAt: '2026-12-09T12:00:00.000Z' },
    ] as OrderStatusChange[];
    const audit = [{ id: 'a1', createdAt: '2026-12-09T11:00:00.000Z' }] as OrderAuditLog[];

    expect(buildTimeline(status, audit).map((entry) => entry.id)).toEqual([
      'status-s1',
      'audit-a1',
      'status-s2',
    ]);
  });
});

describe('summarizeAuditChanges', () => {
  it('shows money fields from and to, and names the rest', () => {
    const lines = summarizeAuditChanges({
      total: { from: 10000, to: 12000 },
      deliveryFee: { from: null, to: 3000 },
      deliveryAddress: { from: 'A', to: 'B' },
      unknownField: { from: 1, to: 2 },
    });

    expect(lines[0]).toMatch(/^Total: .*10\.000 → .*12\.000$/);
    expect(lines[1]).toMatch(/^Domicilio: — → .*3\.000$/);
    expect(lines[2]).toBe(ORDER_DETAIL_MESSAGES.fieldUpdated('Dirección'));
    expect(lines[3]).toBe(ORDER_DETAIL_MESSAGES.fieldUpdated('unknownField'));
  });
});
