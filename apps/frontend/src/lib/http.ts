import { apiFetch } from './apiFetch';

/** Every API call goes through this prefix: Vite (dev) and Vercel (prod) forward it to the backend. */
export const API_BASE_PATH = '/api';

const HTTP_NO_CONTENT = 204;
const NETWORK_ERROR_STATUS = 0;

/** Messages shown to the end user. */
const USER_MESSAGES = {
  network: 'Sin conexión. Revisa tu internet e inténtalo de nuevo.',
  unexpected: 'Ocurrió un error inesperado.',
} as const;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly details: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ErrorEnvelope {
  error?: { code?: string; message?: string; details?: unknown };
}

async function sendRequest(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await apiFetch(`${API_BASE_PATH}${path}`, init);
  } catch {
    throw new ApiError(USER_MESSAGES.network, NETWORK_ERROR_STATUS, 'NETWORK_ERROR');
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as ErrorEnvelope | null;

  return new ApiError(
    body?.error?.message ?? USER_MESSAGES.unexpected,
    response.status,
    body?.error?.code,
    body?.error?.details,
  );
}

/** JSON request to the API. `path` is relative to the base: `request('/users')`. */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await sendRequest(path, init);

  if (!response.ok) throw await toApiError(response);
  if (response.status === HTTP_NO_CONTENT) return undefined as T;

  return (await response.json()) as T;
}

type JsonMethod = 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Builds the init for a request with a JSON body. */
export function jsonRequest(method: JsonMethod, body: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}
