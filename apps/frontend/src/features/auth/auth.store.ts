import { useSyncExternalStore } from 'react';

import {
  AuthApiError,
  login as loginRequest,
  refresh as refreshRequest,
} from './auth.api';
import type { AuthUser } from './auth.types';

export interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: AuthApiError | null;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  isLoading: false,
  isInitialized: false,
  error: null,
};

let state = initialState;
const listeners = new Set<() => void>();

function update(patch: Partial<AuthState>): void {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

let initializationPromise: Promise<void> | null = null;

export const authStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getSnapshot(): AuthState {
    return state;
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
        const authError =
          error instanceof AuthApiError
            ? error
            : new AuthApiError('No fue posible iniciar sesión', 0);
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

  async login(email: string, password: string): Promise<AuthUser> {
    update({ isLoading: true, error: null });

    try {
      const response = await loginRequest(email, password);
      update({
        accessToken: response.accessToken,
        user: response.user,
        isLoading: false,
        error: null,
      });
      return response.user;
    } catch (error) {
      const authError =
        error instanceof AuthApiError
          ? error
          : new AuthApiError('No fue posible iniciar sesión', 0);
      update({ accessToken: null, user: null, isLoading: false, error: authError });
      throw authError;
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
