import { afterEach, describe, expect, it, vi } from 'vitest';

import { createHealthService } from './health.service.js';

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
      expect((report.cause as Error).message).toMatch(/timed out/);
    }
  });

  it('clears the timeout timer when the check finishes first', async () => {
    vi.useFakeTimers();
    const service = createHealthService(async () => {});

    await service.check();

    expect(vi.getTimerCount()).toBe(0);
  });
});
