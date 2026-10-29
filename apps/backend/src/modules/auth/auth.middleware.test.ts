import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../shared/errors/error-handler.js';
import { InMemoryUserPermissionCache } from './auth.cache.js';
import { createAuthenticate, createRequirePermission } from './auth.middleware.js';
import type { AuthRepository, UserWithPermissions } from './auth.repository.js';

const JWT_SECRET = 'test-secret-at-least-32-characters-long';

function signToken(
  user: { id: string; email: string; role: string; systemRole: 'ADMIN' | 'DEV' | null },
  options: {
    expiresIn?: jwt.SignOptions['expiresIn'];
    algorithm?: jwt.Algorithm;
    sandbox?: boolean;
    secret?: string;
  } = {},
): string {
  const payload: Record<string, unknown> = {
    email: user.email,
    role: user.role,
    systemRole: user.systemRole,
  };
  if (options.sandbox !== undefined) {
    payload.sandbox = options.sandbox;
  }

  const signOptions: jwt.SignOptions = {
    algorithm: options.algorithm ?? 'HS256',
    subject: user.id,
    expiresIn: options.expiresIn ?? '15m',
    issuer: 'naticake',
    audience: 'naticake-web',
  };

  return jwt.sign(payload, options.secret ?? JWT_SECRET, signOptions);
}

describe('Auth Middleware (HT-06: authenticate & requirePermission)', () => {
  let mockRepository: Pick<AuthRepository, 'findByIdWithPermissions'>;
  let cache: InMemoryUserPermissionCache;
  let authenticateMiddleware: express.RequestHandler;
  let requirePermissionMiddleware: ReturnType<typeof createRequirePermission>;

  beforeEach(() => {
    cache = new InMemoryUserPermissionCache(60);
    mockRepository = {
      findByIdWithPermissions: vi.fn(),
    };
    authenticateMiddleware = createAuthenticate({
      jwtSecret: JWT_SECRET,
      repository: mockRepository,
      cache,
    });
    requirePermissionMiddleware = createRequirePermission();
  });

  function buildTestApp() {
    const app = express();
    app.use(express.json());

    // Public route
    app.get('/public', (_req, res) => res.json({ ok: true }));

    // Protected route: require authenticate
    app.get('/me', authenticateMiddleware, (req, res) => {
      res.json({ user: req.user });
    });

    // Protected route: requires "payments:confirm"
    app.post(
      '/payments/confirm',
      authenticateMiddleware,
      requirePermissionMiddleware('payments:confirm'),
      (_req, res) => res.status(200).json({ confirmed: true }),
    );

    // Protected route: requires "orders:view"
    app.get(
      '/orders',
      authenticateMiddleware,
      requirePermissionMiddleware('orders:view'),
      (_req, res) => res.status(200).json({ orders: [] }),
    );

    // Protected route: requires at least one of ["orders:deliver", "payments:confirm"]
    app.post(
      '/operations/flexible',
      authenticateMiddleware,
      requirePermissionMiddleware(['orders:deliver', 'payments:confirm']),
      (_req, res) => res.status(200).json({ success: true }),
    );

    app.use(errorHandler);
    return app;
  }

  // =========================================================================
  // CRITERIO 1: Usuario sin el permiso -> 403 FORBIDDEN
  // =========================================================================
  it('Criterio 1: responde 403 FORBIDDEN cuando un usuario con cargo Cocina intenta confirmar pagos', async () => {
    const kitchenUser: UserWithPermissions = {
      id: 'user-kitchen',
      email: 'kitchen@naticake.test',
      name: 'Cocinero 1',
      isActive: true,
      role: { id: 'role-kitchen', name: 'Cocina', systemRole: null },
      permissions: ['orders:view', 'orders:advance_kitchen'],
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(kitchenUser);

    const token = signToken({
      id: kitchenUser.id,
      email: kitchenUser.email,
      role: kitchenUser.role.name,
      systemRole: null,
    });

    const app = buildTestApp();
    const res = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(res.body.error?.code).toBe('FORBIDDEN');
  });

  // =========================================================================
  // CRITERIO 2: Bypass del Administrador -> 200 Authorized
  // =========================================================================
  it('Criterio 2: usuario con cargo Admin accede a cualquier ruta protegida sin consultar array de permisos', async () => {
    const adminUser: UserWithPermissions = {
      id: 'user-admin',
      email: 'admin@naticake.test',
      name: 'Administrador',
      isActive: true,
      role: { id: 'role-admin', name: 'Admin', systemRole: 'ADMIN' },
      permissions: [], // Admin has empty permissions array by design
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(adminUser);

    const token = signToken({
      id: adminUser.id,
      email: adminUser.email,
      role: adminUser.role.name,
      systemRole: 'ADMIN',
    });

    const app = buildTestApp();

    // Admin calling payments:confirm
    const resPayment = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${token}`);

    expect(resPayment.status).toBe(200);
    expect(resPayment.body).toEqual({ confirmed: true });

    // Admin calling orders
    const resOrders = await request(app).get('/orders').set('Authorization', `Bearer ${token}`);

    expect(resOrders.status).toBe(200);
    expect(resOrders.body).toEqual({ orders: [] });
  });

  // =========================================================================
  // CRITERIO 3: Cambio de cargo / Invalidación de caché
  // =========================================================================
  it('Criterio 3: al invalidar la caché tras un cambio de cargo, la siguiente solicitud obtiene los permisos actualizados de inmediato', async () => {
    // 1. Initial position: Cajero (has payments:confirm)
    const initialUser: UserWithPermissions = {
      id: 'user-staff-1',
      email: 'staff@naticake.test',
      name: 'Staff Versátil',
      isActive: true,
      role: { id: 'role-cashier', name: 'Cajero', systemRole: null },
      permissions: ['orders:view', 'payments:confirm'],
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(initialUser);

    const token = signToken({
      id: initialUser.id,
      email: initialUser.email,
      role: initialUser.role.name,
      systemRole: null,
    });

    const app = buildTestApp();

    // First request: can confirm payments
    const res1 = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${token}`);
    expect(res1.status).toBe(200);
    expect(mockRepository.findByIdWithPermissions).toHaveBeenCalledTimes(1);

    // Second request: hits the cache (0 additional DB calls)
    const res2 = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${token}`);
    expect(res2.status).toBe(200);
    expect(mockRepository.findByIdWithPermissions).toHaveBeenCalledTimes(1);

    // 2. Change position to Cocina (does NOT have payments:confirm)
    const updatedUser: UserWithPermissions = {
      ...initialUser,
      role: { id: 'role-kitchen', name: 'Cocina', systemRole: null },
      permissions: ['orders:view', 'orders:advance_kitchen'],
    };
    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(updatedUser);

    // Invalidate cache immediately for this user (RF-HT06-4)
    cache.invalidate(initialUser.id);

    // Third request: cache miss, fetches updated user from repository, fails with 403
    const res3 = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${token}`);

    expect(res3.status).toBe(403);
    expect(res3.body).toMatchObject({ code: 'FORBIDDEN' });
    expect(mockRepository.findByIdWithPermissions).toHaveBeenCalledTimes(2);
  });

  // =========================================================================
  // CRITERIO 4: Token manipulado / Algoritmo incorrecto / Expirado -> 401 UNAUTHORIZED
  // =========================================================================
  it('Criterio 4a: responde 401 UNAUTHORIZED cuando el token tiene la firma alterada', async () => {
    const validToken = signToken({
      id: 'u-1',
      email: 'user@naticake.test',
      role: 'Cashier',
      systemRole: null,
    });
    // Tamper the signature part
    const tamperedToken = `${validToken.slice(0, -6)}xxxxxx`;

    const app = buildTestApp();
    const res = await request(app).get('/orders').set('Authorization', `Bearer ${tamperedToken}`);

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(mockRepository.findByIdWithPermissions).not.toHaveBeenCalled();
  });

  it('Criterio 4b: responde 401 UNAUTHORIZED cuando el token usa un algoritmo distinto a HS256', async () => {
    // Generate token signed with 'none' algorithm
    const payload = {
      sub: 'u-1',
      email: 'user@naticake.test',
      role: 'Admin',
      systemRole: 'ADMIN',
      iss: 'naticake',
      aud: 'naticake-web',
    };
    const unsignedToken = jwt.sign(payload, '', { algorithm: 'none' });

    const app = buildTestApp();
    const res = await request(app).get('/orders').set('Authorization', `Bearer ${unsignedToken}`);

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(mockRepository.findByIdWithPermissions).not.toHaveBeenCalled();
  });

  it('Criterio 4c: responde 401 UNAUTHORIZED cuando el token ha expirado', async () => {
    const expiredToken = signToken(
      { id: 'u-1', email: 'user@naticake.test', role: 'Cashier', systemRole: null },
      { expiresIn: -10 },
    );

    const app = buildTestApp();
    const res = await request(app).get('/orders').set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(mockRepository.findByIdWithPermissions).not.toHaveBeenCalled();
  });

  it('Criterio 4d: responde 401 UNAUTHORIZED cuando el header Authorization está ausente o malformado', async () => {
    const app = buildTestApp();

    const resNoHeader = await request(app).get('/orders');
    expect(resNoHeader.status).toBe(401);
    expect(resNoHeader.body).toMatchObject({ code: 'UNAUTHORIZED' });

    const resMalformed = await request(app).get('/orders').set('Authorization', 'Basic 123456');
    expect(resMalformed.status).toBe(401);
    expect(resMalformed.body).toMatchObject({ code: 'UNAUTHORIZED' });
  });

  // =========================================================================
  // CRITERIO 5: Usuario desactivado con token vigente -> 401 UNAUTHORIZED
  // =========================================================================
  it('Criterio 5: responde 401 UNAUTHORIZED si el usuario está inactivo aunque el access token no haya expirado', async () => {
    const inactiveUser: UserWithPermissions = {
      id: 'user-inactive',
      email: 'inactive@naticake.test',
      name: 'Usuario Desactivado',
      isActive: false, // Inactive!
      role: { id: 'role-cashier', name: 'Cajero', systemRole: null },
      permissions: ['orders:view'],
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(inactiveUser);

    const token = signToken({
      id: inactiveUser.id,
      email: inactiveUser.email,
      role: inactiveUser.role.name,
      systemRole: null,
    });

    const app = buildTestApp();
    const res = await request(app).get('/orders').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });

  // =========================================================================
  // CRITERIO 6: Admin desactivado con token vigente -> 401 UNAUTHORIZED
  // =========================================================================
  it('Criterio 6: responde 401 UNAUTHORIZED a un Administrador desactivado (el bypass de admin NO omite verificación de activo)', async () => {
    const inactiveAdmin: UserWithPermissions = {
      id: 'admin-inactive',
      email: 'admin.inactive@naticake.test',
      name: 'Admin Bloqueado',
      isActive: false, // Inactive Admin!
      role: { id: 'role-admin', name: 'Admin', systemRole: 'ADMIN' },
      permissions: [],
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(inactiveAdmin);

    const token = signToken({
      id: inactiveAdmin.id,
      email: inactiveAdmin.email,
      role: inactiveAdmin.role.name,
      systemRole: 'ADMIN',
    });

    const app = buildTestApp();
    const res = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });

  // =========================================================================
  // CRITERIO 7: Dev sin sandbox -> 403 FORBIDDEN
  // =========================================================================
  it('Criterio 7a: responde 403 FORBIDDEN cuando un usuario DEV intenta operar sin sandbox activo', async () => {
    const devUser: UserWithPermissions = {
      id: 'user-dev',
      email: 'dev@naticake.test',
      name: 'Dev Soporte',
      isActive: true,
      role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' },
      permissions: ['orders:view', 'payments:confirm'],
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(devUser);

    // Token without sandbox mark, and no X-Sandbox header
    const token = signToken(
      {
        id: devUser.id,
        email: devUser.email,
        role: devUser.role.name,
        systemRole: 'DEV',
      },
      { sandbox: false },
    );

    const app = buildTestApp();
    const res = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('Criterio 7b: autoriza con 200 a un usuario DEV cuando el sandbox está activo (vía token o header)', async () => {
    const devUser: UserWithPermissions = {
      id: 'user-dev',
      email: 'dev@naticake.test',
      name: 'Dev Soporte',
      isActive: true,
      role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' },
      permissions: ['orders:view', 'payments:confirm'],
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(devUser);

    // Token WITH sandbox: true
    const tokenWithSandbox = signToken(
      {
        id: devUser.id,
        email: devUser.email,
        role: devUser.role.name,
        systemRole: 'DEV',
      },
      { sandbox: true },
    );

    const app = buildTestApp();
    const resToken = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${tokenWithSandbox}`);

    expect(resToken.status).toBe(200);
    expect(resToken.body).toEqual({ confirmed: true });

    // Or token with X-Sandbox: true header
    const tokenRegular = signToken(
      {
        id: devUser.id,
        email: devUser.email,
        role: devUser.role.name,
        systemRole: 'DEV',
      },
      { sandbox: false },
    );

    const resHeader = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${tokenRegular}`)
      .set('X-Sandbox', 'true');

    expect(resHeader.status).toBe(200);
    expect(resHeader.body).toEqual({ confirmed: true });
  });

  it('Criterio 7c: un usuario DEV en sandbox que NO tiene el permiso requerido recibe 403', async () => {
    const devUser: UserWithPermissions = {
      id: 'user-dev',
      email: 'dev@naticake.test',
      name: 'Dev Soporte',
      isActive: true,
      role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' },
      permissions: ['orders:view'], // Does NOT have payments:confirm
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(devUser);

    const token = signToken(
      {
        id: devUser.id,
        email: devUser.email,
        role: devUser.role.name,
        systemRole: 'DEV',
      },
      { sandbox: true },
    );

    const app = buildTestApp();
    const res = await request(app)
      .post('/payments/confirm')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ code: 'FORBIDDEN' });
  });

  // =========================================================================
  // Verificación de arreglo de permisos (al menos uno requerido)
  // =========================================================================
  it('autoriza si el usuario cuenta con al menos uno de los permisos requeridos cuando se pasa un arreglo', async () => {
    const courierUser: UserWithPermissions = {
      id: 'user-courier',
      email: 'courier@naticake.test',
      name: 'Repartidor',
      isActive: true,
      role: { id: 'role-courier', name: 'Repartidor', systemRole: null },
      permissions: ['orders:deliver'], // Has orders:deliver, but not payments:confirm
    };

    vi.mocked(mockRepository.findByIdWithPermissions).mockResolvedValue(courierUser);

    const token = signToken({
      id: courierUser.id,
      email: courierUser.email,
      role: courierUser.role.name,
      systemRole: null,
    });

    const app = buildTestApp();
    const res = await request(app)
      .post('/operations/flexible')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true });
  });
});
