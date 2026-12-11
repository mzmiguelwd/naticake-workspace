import { authStore } from '../features/auth/auth.store';
import { HTTP_STATUS } from './http-status';

/**
 * fetch for authenticated API calls: sends the in-memory access token and, if the API
 * answers 401, renews the session once and retries the request once (RF-HU02-5).
 * If renewal fails, the original 401 is returned: the store has already closed the
 * session when the refresh token was rejected, and ProtectedRoute redirects to /login.
 * Use string or JSON bodies: a stream body cannot be sent twice.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const sendWithToken = (token: string | null): Promise<Response> => {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);

    return fetch(input, { ...init, headers });
  };

  const response = await sendWithToken(authStore.getAccessToken());
  if (response.status !== HTTP_STATUS.unauthorized) return response;

  try {
    const renewedToken = await authStore.refreshSession();
    return await sendWithToken(renewedToken);
  } catch {
    return response;
  }
}
