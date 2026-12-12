import { ApiError } from './api-error';
import { apiFetch } from './api-fetch';
import { HTTP_STATUS } from './http-status';

export { ApiError, type FieldError } from './api-error';

/** Every API call goes through this prefix: Vite (dev) and Vercel (prod) forward it to the backend. */
export const API_BASE_PATH = '/api';

/** Messages shown to the end user. */
const USER_MESSAGES = {
  network: 'Sin conexión. Revisa tu internet e inténtalo de nuevo.',
  unexpected: 'Ocurrió un error inesperado.',
} as const;

interface ErrorEnvelope {
  error?: { code?: string; message?: string; details?: unknown };
}

async function sendRequest(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await apiFetch(`${API_BASE_PATH}${path}`, init);
  } catch {
    throw new ApiError(USER_MESSAGES.network, HTTP_STATUS.noResponse, 'NETWORK_ERROR');
  }
}

async function errorFromResponse(response: Response): Promise<ApiError> {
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

  if (!response.ok) throw await errorFromResponse(response);
  if (response.status === HTTP_STATUS.noContent) return undefined as T;

  return (await response.json()) as T;
}

/** A file from the API (an authenticated download, such as a payment proof). */
export async function requestBlob(path: string): Promise<Blob> {
  const response = await sendRequest(path);

  if (!response.ok) throw await errorFromResponse(response);

  return response.blob();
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
