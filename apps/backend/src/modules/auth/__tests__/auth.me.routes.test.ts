import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { InMemoryUserPermissionCache } from '../auth.cache.js';
import { createAuthController } from '../auth.controller.js';
import { createAuthenticate } from '../auth.middleware.js';
import { createLoginRateLimiter } from '../auth.rate-limit.js';
import type { UserWithPermissions } from '../auth.repository.js';
import { createAuthRouter } from '../auth.routes.js';
import type { AuthService } from '../auth.service.js';

const JWT_SECRET = 'test-secret-at-least-32-characters-long';
const findByIdWithPermissions = vi.fn();

function tokenFor(userId: string): string {
  return jwt.sign({ email: 'x@naticake.test' }, JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '15m',
    issuer: 'naticake',
    audience: 'naticake-web',
  });
}

function buildApp() {
  const authenticate = createAuthenticate({
    jwtSecret: JWT_SECRET,
    repository: { findByIdWithPermissions },
    cache: new InMemoryUserPermissionCache(60),
  });
  const service = { login: vi.fn(), refresh: vi.fn(), logout: vi.fn() } satisfies AuthService;
  const app = express();
  app.use(express.json());
  app.use(
    '/auth',
    createAuthRouter(
      createAuthController(service),
      createLoginRateLimiter(),
      undefined,
      authenticate,
    ),
  );
  app.use(errorHandler);
  return app;
}

function user(overrides: Partial<UserWithPermissions> = {}): UserWithPermissions {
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

describe('GET /auth/me', () => {
  beforeEach(() => findByIdWithPermissions.mockReset());

  it('returns the user, role, permissions and sandbox flag', async () => {
    findByIdWithPermissions.mockResolvedValue(user());

    const res = await request(buildApp())
      .get('/auth/me')
      .set('Authorization', `Bearer ${tokenFor('user-1')}`);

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
    findByIdWithPermissions.mockResolvedValue(
      user({ role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' }, permissions: [] }),
    );

    const res = await request(buildApp())
      .get('/auth/me')
      .set('Authorization', `Bearer ${tokenFor('user-1')}`);

    expect(res.body.sandbox).toBe(true);
  });

  it('does not enable sandbox for Admin', async () => {
    findByIdWithPermissions.mockResolvedValue(
      user({ role: { id: 'role-admin', name: 'Admin', systemRole: 'ADMIN' }, permissions: [] }),
    );

    const res = await request(buildApp())
      .get('/auth/me')
      .set('Authorization', `Bearer ${tokenFor('user-1')}`)
      .set('X-Sandbox', 'true');

    expect(res.body.sandbox).toBe(false);
    expect(res.body.permissions).toEqual([]);
  });

  it('answers 401 without a token and does not touch the repository', async () => {
    const res = await request(buildApp()).get('/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(findByIdWithPermissions).not.toHaveBeenCalled();
  });

  it('answers 401 for a deactivated user with a valid token', async () => {
    findByIdWithPermissions.mockResolvedValue(user({ isActive: false }));

    const res = await request(buildApp())
      .get('/auth/me')
      .set('Authorization', `Bearer ${tokenFor('user-1')}`);

    expect(res.status).toBe(401);
  });
});
