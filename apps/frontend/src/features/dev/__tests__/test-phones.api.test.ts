import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiFetch } from '../../../lib/api-fetch.js';
import { testPhonesApi } from '../../dev/test-phones.api.js';

vi.mock('../../../lib/api-fetch', () => ({ apiFetch: vi.fn() }));

beforeEach(() => vi.resetAllMocks());

describe('test phones API', () => {
  it('lists and uses the authenticated same-origin client', async () => {
    vi.mocked(apiFetch).mockResolvedValue(new Response(JSON.stringify({ items: [] })));

    expect(await testPhonesApi.list()).toEqual([]);
    expect(apiFetch).toHaveBeenCalledWith('/api/test-phones', undefined);
  });

  it('sends create, label-only PATCH and DELETE without parsing 204', async () => {
    vi.mocked(apiFetch).mockImplementation(async (_path, init) =>
      init?.method === 'DELETE' ? new Response(null, { status: 204 }) : new Response('{}'),
    );

    await testPhonesApi.create('12345678', 'Test');
    await testPhonesApi.update('12345678', null);
    await testPhonesApi.remove('12345678');

    expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/test-phones/12345678', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: '{"label":null}',
    });
  });

  it.each([403, 409, 422, 500])('handles %s without treating it as success', async (status) => {
    vi.mocked(apiFetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { message: 'Error', details: [{ field: 'phone', message: 'Inválido' }] },
        }),
        { status },
      ),
    );

    await expect(testPhonesApi.list()).rejects.toMatchObject({
      status,
      fields: [{ field: 'phone', message: 'Inválido' }],
    });
  });

  it('handles non-JSON failures', async () => {
    vi.mocked(apiFetch).mockResolvedValue(new Response('offline', { status: 502 }));

    await expect(testPhonesApi.list()).rejects.toMatchObject({ status: 502 });
  });
});
