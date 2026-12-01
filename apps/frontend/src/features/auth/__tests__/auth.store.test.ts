import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const refreshRequest = vi.hoisted(() => vi.fn());
const logoutRequest = vi.hoisted(() => vi.fn());
const meRequest = vi.hoisted(() => vi.fn());

vi.mock('../auth.api', () => {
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
    authApi: {
      login: vi.fn(),
      refresh: refreshRequest,
      logout: logoutRequest,
      fetchMe: meRequest,
    },
  };
});

async function loadStore() {
  vi.resetModules();
  const { authStore } = await import('../auth.store');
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
    ['Kitchen', null, '/kitchen'],
    ['Cashier', null, '/pos'],
    ['Admin', 'ADMIN', '/metrics'],
    ['Dev', 'DEV', '/dev'],
  ] as const)('maps %s to %s', async (roleName, systemRole, expectedRoute) => {
    const { getLandingRoute } = await import('../auth.store');

    const route = getLandingRoute({
      id: `${roleName}-id`,
      username: roleName.toLowerCase(),
      email: `${roleName.toLowerCase()}@naticake.test`,
      name: roleName,
      role: {
        id: `${roleName}-role-id`,
        name: roleName,
        systemRole,
      },
    });

    expect(route).toBe(expectedRoute);
  });
});

describe('authStore session restoration', () => {
  beforeEach(() => {
    refreshRequest.mockReset();
    meRequest.mockReset().mockResolvedValue({
      user: { id: 'admin-id', email: 'admin@naticake.test', name: 'Administrador inicial' },
      role: adminSession.user.role,
      permissions: [],
      sandbox: false,
    });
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
    const { AuthApiError } = await import('../auth.api');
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
    const { AuthApiError } = await import('../auth.api');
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

describe('authStore session renewal and logout', () => {
  beforeEach(() => {
    refreshRequest.mockReset();
    logoutRequest.mockReset();
    meRequest.mockReset().mockResolvedValue({
      user: { id: 'admin-id', email: 'admin@naticake.test', name: 'Administrador inicial' },
      role: adminSession.user.role,
      permissions: [],
      sandbox: false,
    });
  });

  async function signedInStore() {
    refreshRequest.mockResolvedValueOnce(adminSession);
    const authStore = await loadStore();
    await authStore.initialize();
    refreshRequest.mockClear();
    const { AuthApiError } = await import('../auth.api');
    return { authStore, AuthApiError };
  }

  it('shares one in-flight refresh between concurrent callers', async () => {
    const { authStore } = await signedInStore();
    refreshRequest.mockResolvedValue({ ...adminSession, accessToken: 'renewed-token' });

    const [first, second] = await Promise.all([
      authStore.refreshSession(),
      authStore.refreshSession(),
    ]);

    expect(refreshRequest).toHaveBeenCalledOnce();
    expect(first).toBe('renewed-token');
    expect(second).toBe('renewed-token');
    expect(authStore.getAccessToken()).toBe('renewed-token');
  });

  it('can renew again after a refresh has finished', async () => {
    const { authStore } = await signedInStore();
    refreshRequest.mockResolvedValue({ ...adminSession, accessToken: 'renewed-token' });

    await authStore.refreshSession();
    await authStore.refreshSession();

    expect(refreshRequest).toHaveBeenCalledTimes(2);
  });

  it('closes the session when the refresh token is rejected (401)', async () => {
    const { authStore, AuthApiError } = await signedInStore();
    refreshRequest.mockRejectedValue(new AuthApiError('Sesión inválida', 401));

    await expect(authStore.refreshSession()).rejects.toMatchObject({ status: 401 });

    expect(authStore.getSnapshot()).toMatchObject({ accessToken: null, user: null });
  });

  it('keeps the session when renewal fails for lack of network', async () => {
    const { authStore, AuthApiError } = await signedInStore();
    refreshRequest.mockRejectedValue(new AuthApiError('Sin conexión', 0));

    await expect(authStore.refreshSession()).rejects.toMatchObject({ status: 0 });

    expect(authStore.getAccessToken()).toBe(adminSession.accessToken);
    expect(authStore.getSnapshot().user).toEqual(adminSession.user);
  });

  it('does not let a refresh that was in flight reopen a closed session', async () => {
    const { authStore } = await signedInStore();
    let resolveRefresh!: (value: unknown) => void;
    refreshRequest.mockReturnValue(
      new Promise((resolve) => {
        resolveRefresh = resolve;
      }),
    );
    logoutRequest.mockResolvedValue(undefined);

    const pending = authStore.refreshSession();
    await authStore.logout();
    resolveRefresh(adminSession);

    await expect(pending).rejects.toMatchObject({ status: 401 });
    expect(authStore.getAccessToken()).toBeNull();
  });

  it('logout revokes on the server and clears the local session', async () => {
    const { authStore } = await signedInStore();
    logoutRequest.mockResolvedValue(undefined);

    await authStore.logout();

    expect(logoutRequest).toHaveBeenCalledOnce();
    expect(authStore.getSnapshot()).toMatchObject({ accessToken: null, user: null });
  });

  it('logout clears the local session even when the request fails', async () => {
    const { authStore, AuthApiError } = await signedInStore();
    logoutRequest.mockRejectedValue(new AuthApiError('Sin conexión', 0));

    await expect(authStore.logout()).resolves.toBeUndefined();

    expect(authStore.getSnapshot()).toMatchObject({ accessToken: null, user: null });
  });

  it('marks a voluntary logout and an expired session differently', async () => {
    const first = await signedInStore();
    logoutRequest.mockResolvedValue(undefined);
    await first.authStore.logout();
    expect(first.authStore.getSnapshot().endedBy).toBe('user');

    const second = await signedInStore();
    refreshRequest.mockRejectedValue(new second.AuthApiError('Sesión inválida', 401));
    await expect(second.authStore.refreshSession()).rejects.toBeDefined();
    expect(second.authStore.getSnapshot().endedBy).toBe('expired');
  });

  it('loads permissions and the sandbox flag from /auth/me after restoring the session', async () => {
    meRequest.mockResolvedValue({
      user: adminSession.user,
      role: { id: 'role-1', name: 'Cashier', systemRole: null },
      permissions: ['orders:view'],
      sandbox: false,
    });
    refreshRequest.mockResolvedValueOnce(adminSession);
    const authStore = await loadStore();

    await authStore.initialize();

    expect(meRequest).toHaveBeenCalledWith(adminSession.accessToken);
    expect(authStore.getSnapshot().permissions).toEqual(['orders:view']);
  });

  it('keeps the session when /auth/me fails and exposes the error', async () => {
    const { AuthApiError } = await import('../auth.api');
    meRequest.mockRejectedValue(new AuthApiError('Sin conexión', 0));
    refreshRequest.mockResolvedValueOnce(adminSession);
    const authStore = await loadStore();

    await authStore.initialize();

    expect(authStore.getAccessToken()).toBe(adminSession.accessToken);
    expect(authStore.getSnapshot().permissions).toEqual([]);
    expect(authStore.getSnapshot().permissionsError?.status).toBe(0);
  });

  it('can() lets Admin do everything and others only their permissions', async () => {
    const { can } = await import('../auth.store');
    const base = { id: 'u', username: 'u', email: 'u@naticake.test', name: 'U' };
    const admin = { ...base, role: { id: 'r', name: 'Admin', systemRole: 'ADMIN' as const } };
    const cashier = { ...base, role: { id: 'r', name: 'Cashier', systemRole: null } };

    expect(can({ user: admin, permissions: [] }, 'products:manage')).toBe(true);
    expect(can({ user: cashier, permissions: ['orders:view'] }, 'orders:view')).toBe(true);
    expect(can({ user: cashier, permissions: ['orders:view'] }, 'products:manage')).toBe(false);
    expect(can({ user: null, permissions: ['orders:view'] }, 'orders:view')).toBe(false);
  });
});
