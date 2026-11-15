import { describe, expect, it } from 'vitest';

import { shouldShowNoNotificationIndicator } from './orders.view-utils';

const readyAt = '2026-11-20T14:00:00.000Z';
const readyAtMs = new Date(readyAt).getTime();

describe('ready-order notification indicator', () => {
  it('appears at five minutes after readyAt when not yet notified', () => {
    expect(
      shouldShowNoNotificationIndicator(
        { status: 'READY', readyAt, readyNotifiedAt: null },
        readyAtMs + 5 * 60 * 1000,
      ),
    ).toBe(true);
  });

  it('does not appear before five minutes, after notification, or for another status', () => {
    expect(
      shouldShowNoNotificationIndicator(
        { status: 'READY', readyAt, readyNotifiedAt: null },
        readyAtMs + 5 * 60 * 1000 - 1,
      ),
    ).toBe(false);
    expect(
      shouldShowNoNotificationIndicator(
        { status: 'READY', readyAt, readyNotifiedAt: '2026-11-20T14:04:00.000Z' },
        readyAtMs + 6 * 60 * 1000,
      ),
    ).toBe(false);
    expect(
      shouldShowNoNotificationIndicator(
        { status: 'IN_PREPARATION', readyAt, readyNotifiedAt: null },
        readyAtMs + 6 * 60 * 1000,
      ),
    ).toBe(false);
  });
});
