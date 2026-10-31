import { create } from 'zustand';

import {
  AuthApiError,
  fetchMe as meRequest,
  login as loginRequest,
  logout as logoutRequest,
  refresh as refreshRequest,
} from './auth.api';
import type { AuthUser } from './auth.types';

export interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  /** Effective permissions from GET /auth/me. Empty for Admin: see can(). */
  permissions: string[];
  /** Derived from the Dev role by the server; never chosen by the client. */
  sandbox: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: AuthApiError | null;
  /** Set when the session is valid but /auth/me failed. */
  permissionsError: AuthApiError | null;
  /** How the last session ended; decides whether the login page remembers the old route. */
  endedBy: 'user' | 'expired' | null;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  permissions: [],
  sandbox: false,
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
    : new AuthApiError('No fue posible iniciar sesión', 0);
}

let initializationPromise: Promise<void> | null = null;
let refreshPromise: Promise<string> | null = null;
// Incremented every time the session is cleared. Work that started in an older epoch
// (a refresh or a permissions request) must not touch a session that has since ended.
let sessionEpoch = 0;

function clearSession(endedBy: 'user' | 'expired'): void {
  sessionEpoch += 1;
  update({
    accessToken: null,
    user: null,
    permissions: [],
    sandbox: false,
    isLoading: false,
    error: null,
    permissionsError: null,
    endedBy,
  });
}

async function loadPermissions(token: string, epoch: number): Promise<void> {
  try {
    const me = await meRequest(token);
    if (epoch !== sessionEpoch) return;
    update({ permissions: me.permissions, sandbox: me.sandbox, permissionsError: null });
  } catch (error) {
    if (epoch !== sessionEpoch) return;
    // The session stays open: the user can retry with reloadPermissions().
    update({ permissions: [], sandbox: false, permissionsError: toAuthError(error) });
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
        const response = await refreshRequest();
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
   * Permissions are reloaded in the background so the retry is not delayed.
   */
  refreshSession(): Promise<string> {
    if (refreshPromise) return refreshPromise;

    const epoch = sessionEpoch;
    refreshPromise = (async () => {
      try {
        const response = await refreshRequest();
        if (epoch !== sessionEpoch) throw new AuthApiError('Sesión inválida', 401);
        update({ accessToken: response.accessToken, user: response.user, error: null });
        void loadPermissions(response.accessToken, epoch);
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
    update({ isLoading: true, error: null, endedBy: null });

    try {
      const response = await loginRequest(email, password);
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
  if (user.role.systemRole === 'ADMIN') return '/dashboard';
  if (user.role.systemRole === 'DEV') return '/sandbox';

  if (user.role.name === 'Kitchen') return '/kds';
  if (user.role.name === 'Cashier') return '/pos';

  return '/pos';
}
