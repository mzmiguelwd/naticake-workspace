import { expect, it, vi } from 'vitest';
import { lockPhoneIdentityRaw } from './queries.js';

it('uses a parameterized transaction advisory lock with a shared fixed seed', async () => {
  const executor = { $queryRaw: vi.fn().mockResolvedValue([]) };
  await lockPhoneIdentityRaw(executor, '573001112233');
  const [sql, phone] = executor.$queryRaw.mock.calls[0]!;
  expect([...sql]).toEqual(['SELECT pg_advisory_xact_lock(hashtextextended(', ', 80408))::text']);
  expect(phone).toBe('573001112233');
});
