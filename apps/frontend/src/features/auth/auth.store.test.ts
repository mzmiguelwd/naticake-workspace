import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const refreshRequest = vi.hoisted(() => vi.fn());

vi.mock('./auth.api', () => {
  class MockAuthApiError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
      super(message);
      this.name = 'AuthApiError';
      this.status = status;
    }
  }

  return {
    AuthApiError: MockAuthApiError,
    login: vi.fn(),
    refresh: refreshRequest,
  };
});

async function loadStore() {
  vi.resetModules();
  const { authStore } = await import('./auth.store');
  return authStore;
}

const adminSession = {
  accessToken: 'in-memory-access-token',
  expiresIn: 900,
  user: {
    id: 'admin-id',
    email: 'admin@naticake.test',
    name: 'Administrador inicial',
    role: {
      id: 'admin-role-id',
      name: 'Admin',
      systemRole: 'ADMIN' as const,
    },
  },
};

describe('getLandingRoute', () => {
  it.each([
    ['Kitchen', null, '/kds'],
    ['Cashier', null, '/pos'],
    ['Admin', 'ADMIN', '/dashboard'],
    ['Dev', 'DEV', '/sandbox'],
  ] as const)(
    'maps %s to %s',
    async (roleName, systemRole, expectedRoute) => {
      const { getLandingRoute } = await import('./auth.store');

      const route = getLandingRoute({
        id: `${roleName}-id`,
        email: `${roleName.toLowerCase()}@naticake.test`,
        name: roleName,
        role: {
          id: `${roleName}-role-id`,
          name: roleName,
          systemRole,
        },
      });

      expect(route).toBe(expectedRoute);
    },
  );
});

describe('authStore session restoration', () => {
  beforeEach(() => {
    refreshRequest.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('restores the access token and Admin session after a page reload', async () => {
    refreshRequest.mockResolvedValue(adminSession);
    const authStore = await loadStore();

    await authStore.initialize();

    expect(refreshRequest).toHaveBeenCalledOnce();
    expect(authStore.getSnapshot()).toMatchObject({
      accessToken: adminSession.accessToken,
      user: adminSession.user,
      isLoading: false,
      isInitialized: true,
      error: null,
    });
  });

  it('keeps access tokens out of localStorage and sessionStorage', async () => {
    const storageOperations = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
      key: vi.fn(),
      length: 0,
    };
    vi.stubGlobal('localStorage', storageOperations);
    vi.stubGlobal('sessionStorage', storageOperations);
    refreshRequest.mockResolvedValue(adminSession);
    const authStore = await loadStore();

    await authStore.initialize();

    expect(storageOperations.getItem).not.toHaveBeenCalled();
    expect(storageOperations.setItem).not.toHaveBeenCalled();
    expect(storageOperations.removeItem).not.toHaveBeenCalled();
    expect(storageOperations.clear).not.toHaveBeenCalled();
    expect(authStore.getSnapshot().accessToken).toBe(adminSession.accessToken);
  });

  it('deduplicates the refresh call from repeated mount effects', async () => {
    refreshRequest.mockResolvedValue(adminSession);
    const authStore = await loadStore();

    const firstInitialization = authStore.initialize();
    const repeatedInitialization = authStore.initialize();

    expect(repeatedInitialization).toBe(firstInitialization);
    await Promise.all([firstInitialization, repeatedInitialization]);

    expect(refreshRequest).toHaveBeenCalledOnce();
  });

  it('starts unauthenticated when no refresh session exists', async () => {
    const { AuthApiError } = await import('./auth.api');
    refreshRequest.mockRejectedValue(new AuthApiError('Sesión inválida', 401));
    const authStore = await loadStore();

    await authStore.initialize();

    expect(authStore.getSnapshot()).toMatchObject({
      accessToken: null,
      user: null,
      isLoading: false,
      isInitialized: true,
      error: null,
    });
  });

  it('exposes unexpected refresh failures instead of restoring a session', async () => {
    const { AuthApiError } = await import('./auth.api');
    refreshRequest.mockRejectedValue(new AuthApiError('Sin conexión', 0));
    const authStore = await loadStore();

    await authStore.initialize();

    expect(authStore.getSnapshot()).toMatchObject({
      accessToken: null,
      user: null,
      isLoading: false,
      isInitialized: true,
    });
    expect(authStore.getSnapshot().error?.status).toBe(0);
  });
});
