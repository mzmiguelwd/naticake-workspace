import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { InMemoryUserPermissionCache } from '../auth.cache.js';
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from '../auth.constants.js';
import { createAuthController } from '../auth.controller.js';
import { createAuthenticate } from '../auth.middleware.js';
import { createLoginRateLimiter } from '../auth.rate-limit.js';
import { createAuthRouter } from '../auth.routes.js';
import type { AuthService } from '../auth.service.js';
import type { UserWithPermissions } from '../auth.types.js';

const JWT_SECRET = 'test-secret-at-least-32-characters-long';
const findUserWithPermissions = vi.fn();

function tokenFor(userId: string): string {
  return jwt.sign({ email: 'x@naticake.test' }, JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '15m',
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });
}

function buildApp() {
  const authenticate = createAuthenticate({
    jwtSecret: JWT_SECRET,
    repository: { findUserWithPermissions },
    cache: new InMemoryUserPermissionCache(60),
  });
  const service = { login: vi.fn(), refresh: vi.fn(), logout: vi.fn() } satisfies AuthService;

  const app = express();
  app.use(express.json());
  // errorHandler logs 5xx errors through req.log.
  app.use((req, _res, next) => {
    req.log = { error: vi.fn() } as unknown as typeof req.log;
    next();
  });
  app.use(
    '/auth',
    createAuthRouter(createAuthController(service), createLoginRateLimiter(), authenticate),
  );
  app.use(errorHandler);

  return app;
}

function buildUser(overrides: Partial<UserWithPermissions> = {}): UserWithPermissions {
  return {
    id: 'user-1',
    email: 'staff@naticake.test',
    name: 'Staff',
    isActive: true,
    role: { id: 'role-1', name: 'Cashier', systemRole: null },
    permissions: ['orders:view', 'payments:confirm'],
    ...overrides,
  };
}

const getMe = (
  headers: Record<string, string> = { Authorization: `Bearer ${tokenFor('user-1')}` },
) => request(buildApp()).get('/auth/me').set(headers);

describe('GET /auth/me', () => {
  beforeEach(() => findUserWithPermissions.mockReset());

  it('returns the user, role, permissions and sandbox flag', async () => {
    findUserWithPermissions.mockResolvedValue(buildUser());

    const res = await getMe();

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { id: 'user-1', email: 'staff@naticake.test', name: 'Staff' },
      role: { id: 'role-1', name: 'Cashier', systemRole: null },
      permissions: ['orders:view', 'payments:confirm'],
      sandbox: false,
    });
    expect(res.headers['cache-control']).toBe('no-store');
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('derives sandbox from the Dev role, not from anything the client sends', async () => {
    findUserWithPermissions.mockResolvedValue(
      buildUser({ role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' }, permissions: [] }),
    );

    const res = await getMe();

    expect(res.body.sandbox).toBe(true);
  });

  it('does not enable sandbox for a non-Dev role that sends X-Sandbox', async () => {
    findUserWithPermissions.mockResolvedValue(
      buildUser({
        role: { id: 'role-admin', name: 'Admin', systemRole: 'ADMIN' },
        permissions: [],
      }),
    );

    const res = await getMe({
      Authorization: `Bearer ${tokenFor('user-1')}`,
      'X-Sandbox': 'true',
    });

    expect(res.body.sandbox).toBe(false);
    expect(res.body.permissions).toEqual([]);
  });

  it('answers 401 without a token and does not touch the repository', async () => {
    const res = await getMe({});

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(findUserWithPermissions).not.toHaveBeenCalled();
  });

  it('answers 401 for a deactivated user with a valid token', async () => {
    findUserWithPermissions.mockResolvedValue(buildUser({ isActive: false }));

    const res = await getMe();

    expect(res.status).toBe(401);
  });
});
