import { apiFetch } from '../../lib/apiFetch';
import type { OrderDetail, OrdersFilters, OrdersPage } from './orders.types';

const API_URL = import.meta.env.VITE_API_URL ?? '';

function buildQuery(filters: OrdersFilters): string {
  const params = new URLSearchParams();
  params.set('page', String(filters.page));
  filters.status?.forEach((status) => params.append('status', status));

  if (filters.deliveryMethod) params.set('deliveryMethod', filters.deliveryMethod);
  if (filters.scheduledFrom) params.set('scheduledFrom', filters.scheduledFrom);
  if (filters.scheduledTo) params.set('scheduledTo', filters.scheduledTo);
  if (filters.search) params.set('search', filters.search);

  return params.toString();
}

async function handleResponse<T>(response: Response): Promise<T> {
  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.error?.message ?? 'Ocurrió un error inesperado.');
  }

  return body as T;
}

export async function getOrders(
  filters: OrdersFilters,
  signal?: AbortSignal,
): Promise<OrdersPage> {
  const response = await apiFetch(`${API_URL}/orders?${buildQuery(filters)}`, { signal });
  return handleResponse<OrdersPage>(response);
}

export async function getOrderDetail(id: string, signal?: AbortSignal): Promise<OrderDetail> {
  const response = await apiFetch(`${API_URL}/orders/${encodeURIComponent(id)}`, { signal });
  return handleResponse<OrderDetail>(response);
}
