import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '../../lib/apiFetch';
import { cancelOrder, fetchCancellationContext } from './orders.api';
vi.mock('../../lib/apiFetch', () => ({ apiFetch: vi.fn() }));
afterEach(() => vi.resetAllMocks());
describe('HU-12 API', () => {
  it('queries the real same-origin API', async () => {
    vi.mocked(apiFetch).mockResolvedValue(Response.json({ id: 'id' }));
    await fetchCancellationContext(12);
    expect(apiFetch).toHaveBeenCalledExactlyOnceWith(
      '/api/orders/cancellation-context?orderNumber=12',
    );
  });
  it('sends one cancellation with no client scope', async () => {
    vi.mocked(apiFetch).mockResolvedValue(Response.json({ status: 'CANCELLED' }));
    await cancelOrder('id', { reason: 'Motivo válido', refundConfirmed: true });
    expect(apiFetch).toHaveBeenCalledExactlyOnceWith(
      '/api/orders/id/cancel',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ reason: 'Motivo válido', refundConfirmed: true }),
      }),
    );
  });
  it.each([401, 403, 404, 409, 422, 500])('preserves HTTP %i', async (status) => {
    vi.mocked(apiFetch).mockResolvedValue(
      Response.json({ error: { code: 'ERROR', message: 'Mensaje' } }, { status }),
    );
    await expect(cancelOrder('id', { reason: 'Motivo válido' })).rejects.toMatchObject({
      status,
      code: 'ERROR',
    });
    expect(apiFetch).toHaveBeenCalledOnce();
  });
});
