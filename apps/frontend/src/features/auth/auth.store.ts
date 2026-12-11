import { create } from 'zustand';

import { AuthApiError, authApi } from './auth.api';
import { AUTH_MESSAGES, LANDING_ROUTES, ROLE_NAMES } from './auth.constants';
import type { AuthUser } from './auth.types';
import { HTTP_STATUS } from '../../lib/http-status';

type SessionEndReason = 'user' | 'expired';

export interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  /** Effective permissions from GET /auth/me. Empty for Admin: see can(). */
  permissions: string[];
  isLoading: boolean;
  isInitialized: boolean;
  error: AuthApiError | null;
  /** Set when the session is valid but /auth/me failed. */
  permissionsError: AuthApiError | null;
  /** How the last session ended; decides whether the login page remembers the old route. */
  endedBy: SessionEndReason | null;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  permissions: [],
  isLoading: false,
  isInitialized: false,
  error: null,
  permissionsError: null,
  endedBy: null,
};

// The token lives only in this in-memory store. Never add the `persist` middleware.
const useStore = create<AuthState>(() => initialState);

function update(patch: Partial<AuthState>): void {
  useStore.setState(patch);
}

function toAuthError(error: unknown): AuthApiError {
  return error instanceof AuthApiError
    ? error
    : new AuthApiError(AUTH_MESSAGES.loginFailed, HTTP_STATUS.noResponse);
}

let initializationPromise: Promise<void> | null = null;
let refreshPromise: Promise<string> | null = null;
// Incremented every time the session is cleared. Work that started in an older epoch
// (a refresh or a permissions request) must not touch a session that has since ended.
let sessionEpoch = 0;

function clearSession(endedBy: SessionEndReason): void {
  sessionEpoch += 1;
  update({
    accessToken: null,
    user: null,
    permissions: [],
    isLoading: false,
    error: null,
    permissionsError: null,
    endedBy,
  });
}

async function loadPermissions(token: string, epoch: number): Promise<void> {
  try {
    const me = await authApi.fetchMe(token);
    if (epoch !== sessionEpoch) return;
    update({ permissions: me.permissions, permissionsError: null });
  } catch (error) {
    if (epoch !== sessionEpoch) return;
    // The session stays open: the user can retry with reloadPermissions().
    update({ permissions: [], permissionsError: toAuthError(error) });
  }
}

export const authStore = {
  subscribe(listener: () => void): () => void {
    return useStore.subscribe(() => listener());
  },

  getSnapshot(): AuthState {
    return useStore.getState();
  },

  /** Current access token, read at request time. It lives only in memory. */
  getAccessToken(): string | null {
    return useStore.getState().accessToken;
  },

  initialize(): Promise<void> {
    if (initializationPromise) return initializationPromise;

    update({ isLoading: true, error: null });
    initializationPromise = (async () => {
      try {
        const response = await authApi.refresh();
        update({
          accessToken: response.accessToken,
          user: response.user,
          error: null,
          endedBy: null,
        });
        await loadPermissions(response.accessToken, sessionEpoch);
        update({ isLoading: false, isInitialized: true });
      } catch (error) {
        const authError = toAuthError(error);
        update({
          accessToken: null,
          user: null,
          isLoading: false,
          isInitialized: true,
          error: authError.status === HTTP_STATUS.unauthorized ? null : authError,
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
   * Permissions are reloaded in the background so the retry is not delayed.
   */
  refreshSession(): Promise<string> {
    if (refreshPromise) return refreshPromise;

    const epoch = sessionEpoch;
    refreshPromise = (async () => {
      try {
        const response = await authApi.refresh();
        if (epoch !== sessionEpoch)
          throw new AuthApiError(AUTH_MESSAGES.invalidSession, HTTP_STATUS.unauthorized);
        update({ accessToken: response.accessToken, user: response.user, error: null });
        void loadPermissions(response.accessToken, epoch);
        return response.accessToken;
      } catch (error) {
        const authError = toAuthError(error);
        if (authError.status === HTTP_STATUS.unauthorized && epoch === sessionEpoch)
          clearSession('expired');
        throw authError;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  },

  async login(username: string, password: string): Promise<AuthUser> {
    update({ isLoading: true, error: null, endedBy: null });

    try {
      const response = await authApi.login(username, password);
      update({ accessToken: response.accessToken, user: response.user, error: null });
      await loadPermissions(response.accessToken, sessionEpoch);
      update({ isLoading: false });
      return response.user;
    } catch (error) {
      const authError = toAuthError(error);
      update({ accessToken: null, user: null, isLoading: false, error: authError });
      throw authError;
    }
  },

  /** Retries GET /auth/me after a failure, keeping the current session. */
  async reloadPermissions(): Promise<void> {
    const token = useStore.getState().accessToken;
    if (token) await loadPermissions(token, sessionEpoch);
  },

  /** Revokes the session on the server, then always clears it locally. Never throws. */
  async logout(): Promise<void> {
    try {
      await authApi.logout();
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

/** Works with or without a selector: useAuthStore() or useAuthStore((s) => s.permissions). */
export function useAuthStore(): AuthState;
export function useAuthStore<T>(selector: (state: AuthState) => T): T;
export function useAuthStore<T>(selector?: (state: AuthState) => T): AuthState | T {
  return useStore(selector ?? ((state) => state as AuthState | T)) as AuthState | T;
}

/** ADMIN can do everything: the server stores no permission rows for it and applies a bypass. */
export function can(state: Pick<AuthState, 'user' | 'permissions'>, permission: string): boolean {
  if (!state.user) return false;
  return state.user.role.systemRole === 'ADMIN' || state.permissions.includes(permission);
}

export function useCan(permission: string): boolean {
  return useStore((state) => can(state, permission));
}

export function getLandingRoute(user: AuthUser): string {
  if (user.role.systemRole === 'ADMIN') return LANDING_ROUTES.admin;
  if (user.role.systemRole === 'DEV') return LANDING_ROUTES.dev;
  if (user.role.name === ROLE_NAMES.kitchen) return LANDING_ROUTES.kitchen;

  // Cashier and any other role land on the point of sale.
  return LANDING_ROUTES.cashier;
}
