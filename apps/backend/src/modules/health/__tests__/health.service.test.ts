import { afterEach, describe, expect, it, vi } from 'vitest';

import { HEALTH_ERROR_MESSAGES } from '../health.constants.js';
import { createHealthService } from '../health.service.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('health service', () => {
  it('reports ok when the database answers', async () => {
    const service = createHealthService(async () => {});
    expect(await service.check()).toEqual({ status: 'ok' });
  });

  it('reports degraded when the database fails', async () => {
    const cause = new Error('connection refused');
    const service = createHealthService(async () => {
      throw cause;
    });
    expect(await service.check()).toEqual({ status: 'degraded', cause });
  });

  it('reports degraded when the database does not answer in time', async () => {
    vi.useFakeTimers();
    // A check that never settles simulates a hung connection.
    const service = createHealthService(() => new Promise<void>(() => {}));

    const pending = service.check();
    await vi.advanceTimersByTimeAsync(3_000);
    const report = await pending;

    expect(report.status).toBe('degraded');
    if (report.status === 'degraded') {
      expect(report.cause).toBeInstanceOf(Error);
      expect((report.cause as Error).message).toBe(HEALTH_ERROR_MESSAGES.databaseTimeout);
    }
  });

  it('clears the timeout timer when the check finishes first', async () => {
    vi.useFakeTimers();
    const service = createHealthService(async () => {});

    await service.check();

    expect(vi.getTimerCount()).toBe(0);
  });

  // server.ts exits the process on `unhandledRejection`, and a database outage is exactly
  // when a check can fail after the timeout already won. That late failure must not escape.
  it('does not leave an unhandled rejection when the check fails after the timeout', async () => {
    vi.useFakeTimers();
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);

    try {
      let rejectLate!: (reason: Error) => void;
      const service = createHealthService(
        () =>
          new Promise<void>((_, reject) => {
            rejectLate = reject;
          }),
      );

      const pending = service.check();
      await vi.advanceTimersByTimeAsync(3_000);
      expect((await pending).status).toBe('degraded');

      rejectLate(new Error('late failure'));

      // Back to real timers: `setImmediate` is faked otherwise and would never fire.
      vi.useRealTimers();
      await new Promise((resolve) => setImmediate(resolve));

      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });
});
