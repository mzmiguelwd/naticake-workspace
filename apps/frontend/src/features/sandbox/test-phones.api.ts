import { apiFetch } from '../../lib/apiFetch';
import type { TestPhone, FieldError } from './test-phones.types';

export class TestPhonesApiError extends Error {
  readonly status: number;
  readonly fields: FieldError[];
  constructor(message: string, status: number, fields: FieldError[] = []) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}
async function send(path = '', method = 'GET', body?: unknown): Promise<Response> {
  const response = await apiFetch(`/api/test-phones${path}`, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const fields = Array.isArray(data?.error?.details)
      ? data.error.details.filter(
          (item: FieldError) => typeof item?.field === 'string' && typeof item.message === 'string',
        )
      : [];
    throw new TestPhonesApiError(
      response.status === 403
        ? 'No tienes permiso para gestionar teléfonos de prueba.'
        : (data?.error?.message ?? 'No fue posible completar la operación'),
      response.status,
      fields,
    );
  }
  return response;
}
export const testPhonesApi = {
  async list(): Promise<TestPhone[]> {
    return (await (await send()).json()).items;
  },
  async create(phone: string, label: string): Promise<TestPhone> {
    return (await send('', 'POST', { phone, label })).json();
  },
  async update(phone: string, label: string | null): Promise<TestPhone> {
    return (await send(`/${encodeURIComponent(phone)}`, 'PATCH', { label })).json();
  },
  async remove(phone: string): Promise<void> {
    await send(`/${encodeURIComponent(phone)}`, 'DELETE');
  },
};
