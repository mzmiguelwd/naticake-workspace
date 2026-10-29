import { useSyncExternalStore } from 'react';

import {
  AuthApiError,
  login as loginRequest,
  logout as logoutRequest,
  refresh as refreshRequest,
} from './auth.api';
import type { AuthUser } from './auth.types';

export interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: AuthApiError | null;
  /** How the last session ended; decides whether the login page remembers the old route. */
  endedBy: 'user' | 'expired' | null;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  isLoading: false,
  isInitialized: false,
  error: null,
  endedBy: null,
};

let state = initialState;
const listeners = new Set<() => void>();

function update(patch: Partial<AuthState>): void {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function toAuthError(error: unknown): AuthApiError {
  return error instanceof AuthApiError
    ? error
    : new AuthApiError('No fue posible iniciar sesión', 0);
}

let initializationPromise: Promise<void> | null = null;
let refreshPromise: Promise<string> | null = null;
// Incremented every time the session is cleared. A refresh that started in an older
// epoch must not bring a closed session back to life when it finishes.
let sessionEpoch = 0;

function clearSession(endedBy: 'user' | 'expired'): void {
  sessionEpoch += 1;
  update({ accessToken: null, user: null, isLoading: false, error: null, endedBy });
}

export const authStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getSnapshot(): AuthState {
    return state;
  },

  /** Current access token, read at request time. It lives only in memory. */
  getAccessToken(): string | null {
    return state.accessToken;
  },

  initialize(): Promise<void> {
    if (initializationPromise) return initializationPromise;

    update({ isLoading: true, error: null });
    initializationPromise = (async () => {
      try {
        const response = await refreshRequest();
        update({
          accessToken: response.accessToken,
          user: response.user,
          isLoading: false,
          isInitialized: true,
          error: null,
        });
      } catch (error) {
        const authError = toAuthError(error);
        update({
          accessToken: null,
          user: null,
          isLoading: false,
          isInitialized: true,
          error: authError.status === 401 ? null : authError,
        });
      }
    })();

    return initializationPromise;
  },

  /**
   * Renews the access token. Concurrent callers share one request (the refresh token
   * rotates, so two parallel requests would look like token reuse).
   * A 401 means the session is over: it is cleared and ProtectedRoute sends the user to
   * /login. Any other failure (for example no network) keeps the session untouched.
   */
  refreshSession(): Promise<string> {
    if (refreshPromise) return refreshPromise;

    const epoch = sessionEpoch;
    refreshPromise = (async () => {
      try {
        const response = await refreshRequest();
        if (epoch !== sessionEpoch) throw new AuthApiError('Sesión inválida', 401);
        update({ accessToken: response.accessToken, user: response.user, error: null });
        return response.accessToken;
      } catch (error) {
        const authError = toAuthError(error);
        if (authError.status === 401 && epoch === sessionEpoch) clearSession('expired');
        throw authError;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },

  async login(email: string, password: string): Promise<AuthUser> {
    update({ isLoading: true, error: null });

    try {
      const response = await loginRequest(email, password);
      update({
        accessToken: response.accessToken,
        user: response.user,
        isLoading: false,
        error: null,
        endedBy: null,
      });
      return response.user;
    } catch (error) {
      const authError = toAuthError(error);
      update({ accessToken: null, user: null, isLoading: false, error: authError, endedBy: null });
      throw authError;
    }
  },

  /** Revokes the session on the server, then always clears it locally. Never throws. */
  async logout(): Promise<void> {
    try {
      await logoutRequest();
    } catch {
      // The server call is best effort: the local session must close anyway.
    } finally {
      clearSession('user');
      initializationPromise = null;
    }
  },

  clearError(): void {
    update({ error: null });
  },
};

export function useAuthStore(): AuthState {
  return useSyncExternalStore(authStore.subscribe, authStore.getSnapshot, authStore.getSnapshot);
}

export function getLandingRoute(user: AuthUser): string {
  if (user.role.systemRole === 'ADMIN') return '/dashboard';
  if (user.role.systemRole === 'DEV') return '/sandbox';

  if (user.role.name === 'Kitchen') return '/kds';
  if (user.role.name === 'Cashier') return '/pos';

  return '/pos';
}
