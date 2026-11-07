import { apiFetch } from '../../lib/apiFetch';
import type { CancelInput, CancellationContext } from './orders.types';
export class OrdersApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
async function read<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new OrdersApiError(
      response.status,
      body?.error?.code ?? 'REQUEST_FAILED',
      body?.error?.message ?? 'No fue posible completar la operación',
    );
  }
  return response.json() as Promise<T>;
}
export async function fetchCancellationContext(orderNumber: number): Promise<CancellationContext> {
  return read(await apiFetch(`/api/orders/cancellation-context?orderNumber=${orderNumber}`));
}
export async function cancelOrder(
  id: string,
  input: CancelInput,
): Promise<{ id: string; orderNumber: number; status: 'CANCELLED'; cancelledAt: string }> {
  return read(
    await apiFetch(`/api/orders/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  );
}
