import { describe, expect, it } from 'vitest';

import type { KdsQueueItem } from '../kitchen.types';
import {
  formatOrderNumber,
  getElapsedMinutes,
  isUrgentOrder,
  sortQueue,
  upsertQueueItem,
  splitByDay,
} from '../kitchen.utils';

const baseOrder: KdsQueueItem = {
  id: 'o-1',
  orderNumber: 10,
  isTest: false,
  status: 'PENDING',
  source: 'POS',
  deliveryMethod: 'PICKUP',
  scheduledFor: '2026-11-27T20:00:00.000Z',
  readyNotifiedAt: null,
  preparationStartedAt: null,
  maxPrepTimeMinutes: 40,
  customerName: null,
  deliveryNotes: null,
  eventName: null,
  items: [{ id: 'i-1', productId: 'p-1', name: 'Torta', quantity: 1 }],
};

describe('kitchen.utils', () => {
  it('formats live and test order numbers', () => {
    expect(formatOrderNumber(42, false)).toBe('#42');
    expect(formatOrderNumber(42, true)).toBe('T-#42');
  });

  it('sorts queue ascending by scheduledFor', () => {
    const later = {
      ...baseOrder,
      id: 'o-2',
      orderNumber: 11,
      scheduledFor: '2026-11-27T21:00:00.000Z',
    };
    const earlier = {
      ...baseOrder,
      id: 'o-1',
      orderNumber: 12,
      scheduledFor: '2026-11-27T19:00:00.000Z',
    };

    expect(sortQueue([later, earlier]).map((o) => o.id)).toEqual(['o-1', 'o-2']);
  });

  it('keeps READY orders in the queue and removes DELIVERED orders', () => {
    const readyQueue = upsertQueueItem([baseOrder], { ...baseOrder, status: 'READY' });
    expect(readyQueue).toHaveLength(1);
    expect(readyQueue[0]?.status).toBe('READY');

    const deliveredQueue = upsertQueueItem(readyQueue, { ...baseOrder, status: 'DELIVERED' });
    expect(deliveredQueue).toEqual([]);
  });

  it('flags orders scheduled within 60 minutes as urgent', () => {
    const now = Date.parse('2026-11-27T19:15:00.000Z');
    expect(isUrgentOrder('2026-11-27T20:00:00.000Z', now)).toBe(true);
    expect(isUrgentOrder('2026-11-27T21:00:00.000Z', now)).toBe(false);
  });

  it('computes elapsed preparation minutes', () => {
    const now = Date.parse('2026-11-27T20:25:00.000Z');
    expect(getElapsedMinutes('2026-11-27T20:00:00.000Z', now)).toBe(25);
    expect(getElapsedMinutes(null, now)).toBe(0);
  });

  it('keeps today and late orders in today, later days in upcoming (Bogota days)', () => {
    // 2026-12-08 22:00 Bogota (2026-12-09 03:00 UTC): the UTC date already changed.
    const now = Date.parse('2026-12-09T03:00:00.000Z');
    const late = { ...baseOrder, id: 'late', scheduledFor: '2026-12-07T20:00:00.000Z' };
    const tonight = { ...baseOrder, id: 'tonight', scheduledFor: '2026-12-09T04:30:00.000Z' };
    const tomorrow = { ...baseOrder, id: 'tomorrow', scheduledFor: '2026-12-09T17:00:00.000Z' };

    const { today, upcoming } = splitByDay([late, tonight, tomorrow], now);

    expect(today.map((order) => order.id)).toEqual(['late', 'tonight']);
    expect(upcoming.map((order) => order.id)).toEqual(['tomorrow']);
  });
});
