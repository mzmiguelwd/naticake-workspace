import type { ApiErrorResponse, LoginResponse, MeResponse } from './auth.types';

export class AuthApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly retryAfterSeconds?: number;

  constructor(message: string, status: number, code?: string, retryAfterSeconds?: number) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function postAuth<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`/api/auth/${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new AuthApiError('Sin conexión', 0);
  }

  const data = (await response.json().catch(() => null)) as T | ApiErrorResponse | null;

  if (!response.ok) {
    const error = (data as ApiErrorResponse | null)?.error;
    const retryHeader = response.headers.get('Retry-After');
    const retryAfterSeconds = retryHeader ? Number.parseInt(retryHeader, 10) : undefined;

    throw new AuthApiError(
      error?.message ?? 'No fue posible iniciar sesión',
      response.status,
      error?.code,
      Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined,
    );
  }

  return data as T;
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return postAuth<LoginResponse>('login', {
    email: email.trim().toLowerCase(),
    password,
  });
}

export function refresh(): Promise<LoginResponse> {
  return postAuth<LoginResponse>('refresh');
}

export async function logout(): Promise<void> {
  await postAuth<null>('logout');
}

export async function fetchMe(accessToken: string): Promise<MeResponse> {
  let response: Response;
  try {
    response = await fetch('/api/auth/me', {
      credentials: 'include',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    throw new AuthApiError('Sin conexión', 0);
  }

  const data = (await response.json().catch(() => null)) as MeResponse | ApiErrorResponse | null;
  if (!response.ok) {
    const error = (data as ApiErrorResponse | null)?.error;
    throw new AuthApiError(
      error?.message ?? 'No fue posible cargar tu perfil',
      response.status,
      error?.code,
    );
  }
  return data as MeResponse;
}
