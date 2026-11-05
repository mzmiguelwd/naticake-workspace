import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import { describe, expect, it, vi } from 'vitest';

import { createAuthController } from '../auth.controller.js';
import { createAuthRouter } from '../auth.routes.js';
import type { AuthService } from '../auth.service.js';
import { errorHandler } from '../../../shared/errors/error-handler.js';
import { httpErrors } from '../../../shared/errors/app-error.js';
import { createLoginRateLimiter } from '../auth.rate-limit.js';

function createApp(service: AuthService, allowedOrigins?: string[]) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.set('trust proxy', 1);
  app.use(
    '/auth',
    createAuthRouter(createAuthController(service), createLoginRateLimiter(), allowedOrigins),
  );
  app.use(errorHandler);
  return app;
}

const loginInput = { email: 'staff@naticake.test', password: 'Password123!' };

describe('POST /auth/login', () => {
  it('returns 200 for valid credentials', async () => {
    const user = {
      id: 'user-1',
      email: 'staff@naticake.test',
      name: 'Staff Member',
      role: { id: 'role-1', name: 'Kitchen', systemRole: null },
    };
    const session = {
      accessToken: 'signed-access-token',
      expiresIn: 15 * 60,
      refreshToken: 'opaque-refresh-token',
      refreshExpiresAt: new Date('2030-01-01T00:00:00.000Z'),
      user,
    };
    const service = {
      login: vi.fn().mockResolvedValue(session),
      refresh: vi.fn(),
      logout: vi.fn(),
    } satisfies AuthService;

    const response = await request(createApp(service)).post('/auth/login').send({
      email: 'staff@naticake.test',
      password: 'Password123!',
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
      user,
    });
    expect(response.headers['set-cookie']).toHaveLength(1);
    const refreshCookie = response.headers['set-cookie']?.[0];
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain('refreshToken=opaque-refresh-token');
    expect(refreshCookie).toContain('HttpOnly');
    expect(refreshCookie).toContain('Secure');
    expect(refreshCookie).toContain('SameSite=Strict');
    expect(refreshCookie).toContain('Path=/api/auth');
    expect(refreshCookie).toContain('Max-Age=604800');
    expect(JSON.stringify(response.body)).not.toContain(session.refreshToken);
  });

  it('normalizes email before calling the service', async () => {
    const service = {
      refresh: vi.fn(),
      login: vi.fn().mockResolvedValue({
        accessToken: 'signed-access-token',
        expiresIn: 15 * 60,
        refreshToken: 'opaque-refresh-token',
        refreshExpiresAt: new Date('2030-01-01T00:00:00.000Z'),
        user: {
          id: 'user-1',
          email: 'staff@naticake.test',
          name: 'Staff Member',
          role: { id: 'role-1', name: 'Kitchen', systemRole: null },
        },
      }),
      logout: vi.fn(),
    } satisfies AuthService;

    await request(createApp(service)).post('/auth/login').send({
      email: '  STAFF@NATICAKE.TEST  ',
      password: 'Password123!',
    });

    expect(service.login).toHaveBeenCalledWith({
      email: 'staff@naticake.test',
      password: 'Password123!',
    });
  });

  it('allows five failed attempts and blocks the sixth', async () => {
    const service = {
      refresh: vi.fn(),
      login: vi
        .fn()
        .mockRejectedValue(
          httpErrors.unauthorized('INVALID_CREDENTIALS', 'Credenciales inválidas'),
        ),
      logout: vi.fn(),
    } satisfies AuthService;
    const app = createApp(service);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app).post('/auth/login').send(loginInput);
      expect(response.status).toBe(401);
    }

    const blocked = await request(app).post('/auth/login').send(loginInput);

    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    expect(blocked.body).toMatchObject({
      error: {
        code: 'TOO_MANY_LOGIN_ATTEMPTS',
        message: 'Demasiados intentos',
      },
    });
    expect(service.login).toHaveBeenCalledTimes(5);
  });

  it('uses the client IP from X-Forwarded-For when the proxy is trusted', async () => {
    const service = {
      login: vi
        .fn()
        .mockRejectedValue(
          httpErrors.unauthorized('INVALID_CREDENTIALS', 'Credenciales inválidas'),
        ),
      refresh: vi.fn(),
      logout: vi.fn(),
    } satisfies AuthService;
    const app = createApp(service);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .post('/auth/login')
        .set('X-Forwarded-For', '203.0.113.10')
        .send(loginInput);
      expect(response.status).toBe(401);
    }

    const blocked = await request(app)
      .post('/auth/login')
      .set('X-Forwarded-For', '203.0.113.10')
      .send(loginInput);
    expect(blocked.status).toBe(429);

    const differentClient = await request(app)
      .post('/auth/login')
      .set('X-Forwarded-For', '203.0.113.11')
      .send(loginInput);
    expect(differentClient.status).toBe(401);
  });

  it('keeps IP and email as separate limiter keys', async () => {
    const service = {
      login: vi
        .fn()
        .mockRejectedValue(
          httpErrors.unauthorized('INVALID_CREDENTIALS', 'Credenciales inválidas'),
        ),
      refresh: vi.fn(),
      logout: vi.fn(),
    } satisfies AuthService;
    const app = createApp(service);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app).post('/auth/login').send(loginInput);
      expect(response.status).toBe(401);
    }

    const differentEmail = await request(app)
      .post('/auth/login')
      .send({ ...loginInput, email: 'another@naticake.test' });

    expect(differentEmail.status).toBe(401);
    expect(differentEmail.headers['retry-after']).toBeUndefined();
  });

  it('does not count successful requests against failed attempts', async () => {
    const user = {
      id: 'user-1',
      email: loginInput.email,
      name: 'Staff Member',
      role: { id: 'role-1', name: 'Kitchen', systemRole: null },
    };
    const session = {
      accessToken: 'signed-access-token',
      expiresIn: 15 * 60,
      refreshToken: 'opaque-refresh-token',
      refreshExpiresAt: new Date('2030-01-01T00:00:00.000Z'),
      user,
    };
    const unauthorized = httpErrors.unauthorized('INVALID_CREDENTIALS', 'Credenciales inválidas');
    const service = {
      login: vi.fn().mockResolvedValueOnce(session).mockRejectedValue(unauthorized),
      refresh: vi.fn(),
      logout: vi.fn(),
    } satisfies AuthService;
    const app = createApp(service);

    expect((await request(app).post('/auth/login').send(loginInput)).status).toBe(200);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app).post('/auth/login').send(loginInput);
      expect(response.status).toBe(401);
    }

    expect((await request(app).post('/auth/login').send(loginInput)).status).toBe(429);
  });

  it('refreshes from the HttpOnly cookie and rotates it', async () => {
    const user = {
      id: 'user-1',
      email: loginInput.email,
      name: 'Staff Member',
      role: { id: 'role-1', name: 'Kitchen', systemRole: null },
    };
    const session = {
      accessToken: 'new-access-token',
      expiresIn: 15 * 60,
      refreshToken: 'new-refresh-token',
      refreshExpiresAt: new Date('2030-01-08T00:00:00.000Z'),
      user,
    };
    const service = {
      login: vi.fn(),
      refresh: vi.fn().mockResolvedValue(session),
      logout: vi.fn(),
    } satisfies AuthService;

    const response = await request(createApp(service))
      .post('/auth/refresh')
      .set('Cookie', 'refreshToken=old-refresh-token');

    expect(response.status).toBe(200);
    expect(service.refresh).toHaveBeenCalledWith('old-refresh-token');
    expect(response.body).toEqual({
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
      user,
    });
    expect(response.headers['set-cookie']).toHaveLength(1);
    expect(response.headers['set-cookie']?.[0]).toContain('refreshToken=new-refresh-token');
  });

  it('returns 401 when the refresh cookie is missing', async () => {
    const service = {
      login: vi.fn(),
      refresh: vi
        .fn()
        .mockRejectedValue(httpErrors.unauthorized('INVALID_REFRESH_TOKEN', 'Sesión inválida')),
      logout: vi.fn(),
    } satisfies AuthService;

    const response = await request(createApp(service)).post('/auth/refresh');

    expect(response.status).toBe(401);
    expect(service.refresh).toHaveBeenCalledWith('');
  });

  it('rejects unexpected origins for refresh requests', async () => {
    const service = {
      login: vi.fn(),
      refresh: vi.fn().mockResolvedValue({
        accessToken: 'new-access-token',
        expiresIn: 15 * 60,
        refreshToken: 'new-refresh-token',
        refreshExpiresAt: new Date('2030-01-08T00:00:00.000Z'),
        user: {
          id: 'user-1',
          email: 'staff@naticake.test',
          name: 'Staff Member',
          role: { id: 'role-1', name: 'Kitchen', systemRole: null },
        },
      }),
      logout: vi.fn(),
    } satisfies AuthService;

    const response = await request(createApp(service))
      .post('/auth/refresh')
      .set('Origin', 'https://evil.example')
      .set('Cookie', 'refreshToken=old-refresh-token');

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({
      error: {
        code: 'FORBIDDEN_ORIGIN',
        message: 'Origen no permitido',
      },
    });
    expect(service.refresh).not.toHaveBeenCalled();
  });

  it('returns 422 for an invalid request', async () => {
    const service = { login: vi.fn(), refresh: vi.fn(), logout: vi.fn() } satisfies AuthService;

    const response = await request(createApp(service)).post('/auth/login').send({
      email: 'not-an-email',
      password: '',
    });

    expect(response.status).toBe(422);
    expect(service.login).not.toHaveBeenCalled();
  });
});

describe('origin guard on POST /auth/refresh', () => {
  const session = {
    accessToken: 'new-access-token',
    expiresIn: 15 * 60,
    refreshToken: 'new-refresh-token',
    refreshExpiresAt: new Date('2030-01-08T00:00:00.000Z'),
    user: {
      id: 'user-1',
      email: 'staff@naticake.test',
      name: 'Staff Member',
      role: { id: 'role-1', name: 'Kitchen', systemRole: null },
    },
  };
  const buildService = () =>
    ({
      login: vi.fn(),
      refresh: vi.fn().mockResolvedValue(session),
      logout: vi.fn(),
    }) satisfies AuthService;

  it('accepts an origin on the default local list', async () => {
    const service = buildService();
    const response = await request(createApp(service))
      .post('/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', 'refreshToken=old-refresh-token');
    expect(response.status).toBe(200);
    expect(service.refresh).toHaveBeenCalledTimes(1);
  });

  it('accepts an origin from the injected list', async () => {
    const service = buildService();
    const response = await request(createApp(service, ['https://naticake.example']))
      .post('/auth/refresh')
      .set('Origin', 'https://naticake.example')
      .set('Cookie', 'refreshToken=old-refresh-token');
    expect(response.status).toBe(200);
  });

  it('replaces the local defaults when a list is injected', async () => {
    const service = buildService();
    const response = await request(createApp(service, ['https://naticake.example']))
      .post('/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', 'refreshToken=old-refresh-token');
    expect(response.status).toBe(403);
    expect(service.refresh).not.toHaveBeenCalled();
  });

  it.each(['null', 'not a url', 'https://naticake.example.evil.test'])(
    'answers 403, not 500, for the origin "%s"',
    async (origin) => {
      const service = buildService();
      const response = await request(createApp(service, ['https://naticake.example']))
        .post('/auth/refresh')
        .set('Origin', origin)
        .set('Cookie', 'refreshToken=old-refresh-token');
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN_ORIGIN');
      expect(service.refresh).not.toHaveBeenCalled();
    },
  );

  it('lets a request without Origin through (non-browser clients)', async () => {
    const service = buildService();
    const response = await request(createApp(service))
      .post('/auth/refresh')
      .set('Cookie', 'refreshToken=old-refresh-token');
    expect(response.status).toBe(200);
  });
});
