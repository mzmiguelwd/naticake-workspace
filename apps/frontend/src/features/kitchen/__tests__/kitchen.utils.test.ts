import { describe, expect, it } from 'vitest';

import type { KdsQueueItem } from '../kitchen.types';
import {
  formatOrderNumber,
  getElapsedMinutes,
  isUrgentOrder,
  sortQueue,
  upsertQueueItem,
} from '../kitchen.utils';

const baseOrder: KdsQueueItem = {
  id: 'o-1',
  orderNumber: 10,
  isTest: false,
  status: 'PENDING',
  deliveryMethod: 'PICKUP',
  scheduledFor: '2026-11-27T20:00:00.000Z',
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
});
