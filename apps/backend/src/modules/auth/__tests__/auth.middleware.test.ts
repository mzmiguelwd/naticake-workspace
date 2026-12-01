import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getRequestContext } from '../../../shared/context/index.js';
import { errorHandler } from '../../../shared/errors/error-handler.js';
import { InMemoryUserPermissionCache } from '../auth.cache.js';
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from '../auth.constants.js';
import {
  createAuthenticate,
  createRequireAdmin,
  createRequirePermission,
} from '../auth.middleware.js';
import type { AuthRepository } from '../auth.repository.js';
import type { UserWithPermissions } from '../auth.types.js';

const JWT_SECRET = 'test-secret-at-least-32-characters-long';

type SignOptions = {
  expiresIn?: jwt.SignOptions['expiresIn'];
  secret?: string;
};

function signToken(user: UserWithPermissions, options: SignOptions = {}): string {
  return jwt.sign(
    { username: user.username, role: user.role.name, systemRole: user.role.systemRole },
    options.secret ?? JWT_SECRET,
    {
      algorithm: 'HS256',
      subject: user.id,
      expiresIn: options.expiresIn ?? '15m',
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    },
  );
}

function buildUser(overrides: Partial<UserWithPermissions> = {}): UserWithPermissions {
  return {
    id: 'user-1',
    username: 'staff',
    email: 'staff@naticake.test',
    name: 'Staff Member',
    isActive: true,
    role: { id: 'role-cashier', name: 'Cashier', systemRole: null },
    permissions: [],
    ...overrides,
  };
}

const bearerFor = (user: UserWithPermissions, options?: SignOptions) =>
  `Bearer ${signToken(user, options)}`;

const UNAUTHORIZED = { status: 401, code: 'UNAUTHORIZED' };
const FORBIDDEN = { status: 403, code: 'FORBIDDEN' };

describe('authenticate and requirePermission', () => {
  let repository: Pick<AuthRepository, 'findUserWithPermissions'>;
  let cache: InMemoryUserPermissionCache;
  let authenticate: express.RequestHandler;
  let requirePermission: ReturnType<typeof createRequirePermission>;

  beforeEach(() => {
    cache = new InMemoryUserPermissionCache(60);
    repository = { findUserWithPermissions: vi.fn() };
    authenticate = createAuthenticate({ jwtSecret: JWT_SECRET, repository, cache });
    requirePermission = createRequirePermission();
  });

  const loadsUser = (user: UserWithPermissions) =>
    vi.mocked(repository.findUserWithPermissions).mockResolvedValue(user);

  function buildTestApp() {
    const app = express();
    const requireAdmin = createRequireAdmin();
    app.use(express.json());
    // errorHandler logs 5xx errors through req.log.
    app.use((req, _res, next) => {
      req.log = { error: vi.fn() } as unknown as typeof req.log;
      next();
    });

    app.get('/me', authenticate, (req, res) => {
      res.json({ user: req.user });
    });
    app.get('/orders', authenticate, requirePermission('orders:view'), (_req, res) => {
      res.json({ orders: [] });
    });
    app.get('/context', authenticate, (_req, res) => {
      res.json({ context: getRequestContext() });
    });
    app.post('/admin-only', authenticate, requireAdmin, (_req, res) => {
      res.json({ ok: true });
    });
    app.post(
      '/payments/confirm',
      authenticate,
      requirePermission('payments:confirm'),
      (_req, res) => {
        res.json({ confirmed: true });
      },
    );
    app.post(
      '/operations/flexible',
      authenticate,
      requirePermission(['orders:deliver', 'payments:confirm']),
      (_req, res) => {
        res.json({ success: true });
      },
    );

    app.use(errorHandler);

    return app;
  }

  describe('permissions', () => {
    it('answers 403 FORBIDDEN when the user lacks the permission', async () => {
      const kitchen = buildUser({ permissions: ['orders:view', 'orders:advance_kitchen'] });
      loadsUser(kitchen);

      const res = await request(buildTestApp())
        .post('/payments/confirm')
        .set('Authorization', bearerFor(kitchen));

      expect(res.status).toBe(FORBIDDEN.status);
      expect(res.body.error.code).toBe(FORBIDDEN.code);
    });

    it('does not reveal which permission the route requires', async () => {
      const kitchen = buildUser({ permissions: [] });
      loadsUser(kitchen);

      const res = await request(buildTestApp())
        .post('/payments/confirm')
        .set('Authorization', bearerFor(kitchen));

      expect(JSON.stringify(res.body)).not.toContain('payments:confirm');
    });

    it('lets an Admin through every route without permission rows', async () => {
      const admin = buildUser({
        role: { id: 'role-admin', name: 'Admin', systemRole: 'ADMIN' },
        permissions: [],
      });
      loadsUser(admin);
      const app = buildTestApp();

      const payment = await request(app)
        .post('/payments/confirm')
        .set('Authorization', bearerFor(admin));
      const orders = await request(app).get('/orders').set('Authorization', bearerFor(admin));

      expect(payment.status).toBe(200);
      expect(orders.status).toBe(200);
    });

    it('authorizes a Dev with the permissions of its role, without sandbox headers', async () => {
      const dev = buildUser({
        role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' },
        permissions: ['payments:confirm'],
      });
      loadsUser(dev);

      const res = await request(buildTestApp())
        .post('/payments/confirm')
        .set('Authorization', bearerFor(dev));

      expect(res.status).toBe(200);
    });

    it('does not let X-Sandbox grant permissions a Dev does not have', async () => {
      const dev = buildUser({
        role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' },
        permissions: ['orders:view'],
      });
      loadsUser(dev);

      const res = await request(buildTestApp())
        .post('/payments/confirm')
        .set('Authorization', bearerFor(dev))
        .set('X-Sandbox', 'true');

      expect(res.status).toBe(FORBIDDEN.status);
      expect(res.body.error.code).toBe(FORBIDDEN.code);
    });

    it('authorizes when the user has at least one of several required permissions', async () => {
      const courier = buildUser({ permissions: ['orders:deliver'] });
      loadsUser(courier);

      const res = await request(buildTestApp())
        .post('/operations/flexible')
        .set('Authorization', bearerFor(courier));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ success: true });
    });
  });

  describe('cache', () => {
    it('serves repeated requests from the cache and reloads after an invalidation', async () => {
      const cashier = buildUser({ permissions: ['payments:confirm'] });
      loadsUser(cashier);
      const app = buildTestApp();
      const confirm = () =>
        request(app).post('/payments/confirm').set('Authorization', bearerFor(cashier));

      expect((await confirm()).status).toBe(200);
      expect((await confirm()).status).toBe(200);
      expect(repository.findUserWithPermissions).toHaveBeenCalledTimes(1);

      // The user moves to a role without the permission and the cache is invalidated.
      loadsUser({
        ...cashier,
        role: { id: 'role-kitchen', name: 'Kitchen', systemRole: null },
        permissions: ['orders:view'],
      });
      cache.invalidate(cashier.id);

      const afterChange = await confirm();

      expect(afterChange.status).toBe(FORBIDDEN.status);
      expect(repository.findUserWithPermissions).toHaveBeenCalledTimes(2);
    });

    it('never caches an inactive user', async () => {
      const inactive = buildUser({ isActive: false });
      loadsUser(inactive);

      await request(buildTestApp()).get('/me').set('Authorization', bearerFor(inactive));

      expect(cache.get(inactive.id)).toBeNull();
    });

    it('drops a cached user that has become inactive', async () => {
      const user = buildUser({ permissions: ['orders:view'] });
      cache.set(user.id, { ...user, isActive: false });

      const res = await request(buildTestApp())
        .get('/orders')
        .set('Authorization', bearerFor(user));

      expect(res.status).toBe(UNAUTHORIZED.status);
      expect(cache.get(user.id)).toBeNull();
    });
  });

  describe('token validation', () => {
    const rejectedWithoutLookup = async (authorization?: string) => {
      const req = request(buildTestApp()).get('/orders');
      const res = await (authorization ? req.set('Authorization', authorization) : req);

      expect(res.status).toBe(UNAUTHORIZED.status);
      expect(res.body.error.code).toBe(UNAUTHORIZED.code);
      expect(repository.findUserWithPermissions).not.toHaveBeenCalled();
    };

    it('rejects a token with a tampered signature', async () => {
      const valid = signToken(buildUser());

      await rejectedWithoutLookup(`Bearer ${valid.slice(0, -6)}xxxxxx`);
    });

    it('rejects a token signed with another secret', async () => {
      await rejectedWithoutLookup(
        bearerFor(buildUser(), { secret: 'another-secret-at-least-32-characters' }),
      );
    });

    it('rejects an unsigned token (algorithm "none")', async () => {
      const unsigned = jwt.sign({ sub: 'u-1', iss: TOKEN_ISSUER, aud: TOKEN_AUDIENCE }, '', {
        algorithm: 'none',
      });

      await rejectedWithoutLookup(`Bearer ${unsigned}`);
    });

    it('rejects an expired token', async () => {
      await rejectedWithoutLookup(bearerFor(buildUser(), { expiresIn: -10 }));
    });

    it('rejects a missing, malformed or empty Authorization header', async () => {
      await rejectedWithoutLookup();
      await rejectedWithoutLookup('Basic 123456');
      await rejectedWithoutLookup('Bearer ');
    });
  });

  describe('inactive users', () => {
    it('rejects an inactive user even with a valid access token', async () => {
      const inactive = buildUser({ isActive: false, permissions: ['orders:view'] });
      loadsUser(inactive);

      const res = await request(buildTestApp())
        .get('/orders')
        .set('Authorization', bearerFor(inactive));

      expect(res.status).toBe(UNAUTHORIZED.status);
      expect(res.body.error.code).toBe(UNAUTHORIZED.code);
    });

    it('rejects an inactive Admin: the admin bypass does not skip the active check', async () => {
      const inactiveAdmin = buildUser({
        isActive: false,
        role: { id: 'role-admin', name: 'Admin', systemRole: 'ADMIN' },
      });
      loadsUser(inactiveAdmin);

      const res = await request(buildTestApp())
        .post('/payments/confirm')
        .set('Authorization', bearerFor(inactiveAdmin));

      expect(res.status).toBe(UNAUTHORIZED.status);
    });

    it('rejects a token whose user no longer exists', async () => {
      vi.mocked(repository.findUserWithPermissions).mockResolvedValue(null);

      const res = await request(buildTestApp())
        .get('/me')
        .set('Authorization', bearerFor(buildUser()));

      expect(res.status).toBe(UNAUTHORIZED.status);
    });
  });

  it('does not expose the password hash in req.user', async () => {
    const user = buildUser();
    loadsUser(user);

    const res = await request(buildTestApp()).get('/me').set('Authorization', bearerFor(user));

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  describe('requireAdmin', () => {
    it('allows an active Admin and rejects non-admin roles including Dev', async () => {
      const admin = buildUser({
        role: { id: 'role-admin', name: 'Admin', systemRole: 'ADMIN' },
      });
      const dev = buildUser({
        id: 'user-dev',
        role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' },
        permissions: ['orders:view'],
      });

      loadsUser(admin);
      const adminRes = await request(buildTestApp())
        .post('/admin-only')
        .set('Authorization', bearerFor(admin));
      expect(adminRes.status).toBe(200);

      loadsUser(dev);
      const devRes = await request(buildTestApp())
        .post('/admin-only')
        .set('Authorization', bearerFor(dev));
      expect(devRes.status).toBe(FORBIDDEN.status);
      expect(devRes.body.error.code).toBe(FORBIDDEN.code);
    });
  });

  describe('request context', () => {
    it('sets isTest to true only for DEV users', async () => {
      const dev = buildUser({
        id: 'dev-1',
        role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' },
      });
      const cashier = buildUser({ id: 'cashier-1' });

      loadsUser(dev);
      const devRes = await request(buildTestApp())
        .get('/context')
        .set('Authorization', bearerFor(dev));
      expect(devRes.status).toBe(200);
      expect(devRes.body.context).toMatchObject({
        userId: 'dev-1',
        systemRole: 'DEV',
        isTest: true,
        actor: 'user',
      });

      loadsUser(cashier);
      const cashierRes = await request(buildTestApp())
        .get('/context')
        .set('Authorization', bearerFor(cashier));
      expect(cashierRes.status).toBe(200);
      expect(cashierRes.body.context).toMatchObject({
        userId: 'cashier-1',
        systemRole: null,
        isTest: false,
        actor: 'user',
      });
    });
  });
});
