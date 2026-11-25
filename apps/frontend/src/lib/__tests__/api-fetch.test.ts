import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const store = vi.hoisted(() => ({
  getAccessToken: vi.fn(),
  refreshSession: vi.fn(),
}));

vi.mock('../../features/auth/auth.store', () => ({ authStore: store }));

import { apiFetch } from '../api-fetch';

const fetchMock = vi.fn();

function sentAuthorization(callIndex: number): string | null {
  const init = fetchMock.mock.calls[callIndex]?.[1] as RequestInit | undefined;
  return new Headers(init?.headers).get('Authorization');
}

describe('apiFetch', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    store.getAccessToken.mockReset().mockReturnValue('old-token');
    store.refreshSession.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the access token and keeps the caller headers', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));

    await apiFetch('/api/orders', { headers: { 'X-Test': '1' } });

    expect(sentAuthorization(0)).toBe('Bearer old-token');
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(init.headers).get('X-Test')).toBe('1');
  });

  it('does not renew or retry when the answer is not a 401', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 403 }));

    const response = await apiFetch('/api/orders');

    expect(response.status).toBe(403);
    expect(store.refreshSession).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('renews the session on 401 and retries once with the new token', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    store.refreshSession.mockResolvedValue('new-token');

    const response = await apiFetch('/api/orders');

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sentAuthorization(0)).toBe('Bearer old-token');
    expect(sentAuthorization(1)).toBe('Bearer new-token');
  });

  it('does not loop when the retry also answers 401', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    store.refreshSession.mockResolvedValue('new-token');

    const response = await apiFetch('/api/orders');

    expect(response.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(store.refreshSession).toHaveBeenCalledOnce();
  });

  it('returns the original 401 without retrying when renewal fails', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    store.refreshSession.mockRejectedValue(new Error('Sesión inválida'));

    const response = await apiFetch('/api/orders');

    expect(response.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
