import { describe, expect, it } from 'vitest';

import { READY_NOTIFICATION_GRACE_MS } from '../orders.constants';
import { isOverdueNotification } from '../orders.utils';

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
