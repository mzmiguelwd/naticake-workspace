import { ApiError, jsonRequest, request } from '../../lib/http';
import type { FieldError, TestPhone } from './test-phones.types';

const TEST_PHONES_PATH = '/test-phones';
const HTTP_FORBIDDEN = 403;

const USER_MESSAGES = {
  forbidden: 'No tienes permiso para gestionar teléfonos de prueba.',
} as const;

function isFieldError(item: unknown): item is FieldError {
  const candidate = item as Partial<FieldError> | null;

  return typeof candidate?.field === 'string' && typeof candidate.message === 'string';
}

export class TestPhonesApiError extends ApiError {
  readonly fields: FieldError[];

  constructor(source: ApiError) {
    super(
      source.status === HTTP_FORBIDDEN ? USER_MESSAGES.forbidden : source.message,
      source.status,
      source.code,
      source.details,
    );
    this.name = 'TestPhonesApiError';
    this.fields = Array.isArray(source.details) ? source.details.filter(isFieldError) : [];
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await request<T>(`${TEST_PHONES_PATH}${path}`, init);
  } catch (error) {
    if (error instanceof ApiError) throw new TestPhonesApiError(error);
    throw error;
  }
}

const phonePath = (phone: string) => `/${encodeURIComponent(phone)}`;

export const testPhonesApi = {
  async list(): Promise<TestPhone[]> {
    const { items } = await call<{ items: TestPhone[] }>('');

    return items;
  },

  create: (phone: string, label: string) =>
    call<TestPhone>('', jsonRequest('POST', { phone, label })),

  update: (phone: string, label: string | null) =>
    call<TestPhone>(phonePath(phone), jsonRequest('PATCH', { label })),

  remove: (phone: string) => call<void>(phonePath(phone), { method: 'DELETE' }),
};
