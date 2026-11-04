import { ApiError } from '../../lib/api-error';
import type { ApiErrorResponse, LoginResponse, MeResponse } from './auth.types';

const AUTH_PATH = '/api/auth';
const NETWORK_ERROR_STATUS = 0;

const USER_MESSAGES = {
  network: 'Sin conexión',
  loginFailed: 'No fue posible iniciar sesión',
  profileFailed: 'No fue posible cargar tu perfil',
} as const;

export class AuthApiError extends ApiError {
  readonly retryAfterSeconds: number | undefined;

  constructor(message: string, status: number, code?: string, retryAfterSeconds?: number) {
    super(message, status, code);
    this.name = 'AuthApiError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function parseRetryAfter(response: Response): number | undefined {
  const header = response.headers.get('Retry-After');
  const seconds = header ? Number.parseInt(header, 10) : Number.NaN;

  return Number.isFinite(seconds) ? seconds : undefined;
}

/**
 * Plain fetch on purpose: auth calls must not go through `apiFetch`, which would try to
 * renew the session on a 401 (and import the auth store, creating a cycle).
 */
async function authRequest<T>(
  path: string,
  init: RequestInit,
  fallbackMessage: string,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${AUTH_PATH}${path}`, { ...init, credentials: 'include' });
  } catch {
    throw new AuthApiError(USER_MESSAGES.network, NETWORK_ERROR_STATUS);
  }

  const data = (await response.json().catch(() => null)) as T | ApiErrorResponse | null;

  if (!response.ok) {
    const error = (data as ApiErrorResponse | null)?.error;

    throw new AuthApiError(
      error?.message ?? fallbackMessage,
      response.status,
      error?.code,
      parseRetryAfter(response),
    );
  }

  return data as T;
}

function post<T>(path: string, body?: unknown): Promise<T> {
  return authRequest<T>(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    USER_MESSAGES.loginFailed,
  );
}

export const authApi = {
  login: (email: string, password: string) =>
    post<LoginResponse>('/login', { email: email.trim().toLowerCase(), password }),

  refresh: () => post<LoginResponse>('/refresh'),

  async logout(): Promise<void> {
    await post<null>('/logout');
  },

  fetchMe: (accessToken: string) =>
    authRequest<MeResponse>(
      '/me',
      { headers: { Authorization: `Bearer ${accessToken}` } },
      USER_MESSAGES.profileFailed,
    ),
};
