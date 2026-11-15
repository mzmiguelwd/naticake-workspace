import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiFetch } from '../../lib/apiFetch';
import { getOrderDetail, getOrders } from './orders.api';

vi.mock('../../lib/apiFetch', () => ({ apiFetch: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(apiFetch).mockResolvedValue(
    new Response(JSON.stringify({ items: [], page: 1, pageSize: 20, total: 0, totalPages: 0 })),
  );
});

describe('orders API client', () => {
  it('sends repeated statuses and all supported list filters', async () => {
    await getOrders({
      page: 2,
      status: ['PAID', 'READY'],
      deliveryMethod: 'PICKUP',
      scheduledFrom: '2026-11-20T00:00:00.000Z',
      scheduledTo: '2026-11-21T00:00:00.000Z',
      search: '573001234567',
    });

    const [url] = vi.mocked(apiFetch).mock.calls[0] ?? [];
    expect(url).toBeDefined();
    const parsedUrl = new URL(String(url), 'http://localhost');
    expect(parsedUrl.searchParams.getAll('status')).toEqual(['PAID', 'READY']);
    expect(parsedUrl.searchParams.get('deliveryMethod')).toBe('PICKUP');
    expect(parsedUrl.searchParams.get('scheduledFrom')).toBe('2026-11-20T00:00:00.000Z');
    expect(parsedUrl.searchParams.get('scheduledTo')).toBe('2026-11-21T00:00:00.000Z');
    expect(parsedUrl.searchParams.get('search')).toBe('573001234567');
    expect(parsedUrl.searchParams.get('page')).toBe('2');
  });

  it('encodes an order ID when requesting its detail', async () => {
    await getOrderDetail('order/with spaces');

    expect(apiFetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/orders\/order%2Fwith%20spaces$/),
      expect.any(Object),
    );
  });
});
