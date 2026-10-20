import { describe, expect, it } from 'vitest';
import { createHealthService } from './health.service.js';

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
});
