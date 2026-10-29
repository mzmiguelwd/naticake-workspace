import { authStore } from '../features/auth/auth.store';

/**
 * fetch for authenticated API calls: sends the in-memory access token and, if the API
 * answers 401, renews the session once and retries the request once (RF-HU02-5).
 * If renewal fails, the original 401 is returned: the store has already closed the
 * session when the refresh token was rejected, and ProtectedRoute redirects to /login.
 * Use string or JSON bodies: a stream body cannot be sent twice.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const send = (token: string | null): Promise<Response> => {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  };

  const response = await send(authStore.getAccessToken());
  if (response.status !== 401) return response;

  let renewedToken: string;
  try {
    renewedToken = await authStore.refreshSession();
  } catch {
    return response;
  }

  return send(renewedToken);
}
