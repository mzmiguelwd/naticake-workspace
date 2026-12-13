import cookieParser from 'cookie-parser';
import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  LOGIN_ACCOUNT_RATE_LIMIT,
  LOGIN_RATE_LIMIT,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  REFRESH_TOKEN_TTL_SECONDS,
} from '../auth.constants.js';
import { createAuthController } from '../auth.controller.js';
import { authErrors } from '../auth.errors.js';
import { createLoginRateLimiter } from '../auth.rate-limit.js';
import { createAuthRouter } from '../auth.routes.js';
import type { AuthService } from '../auth.service.js';
import type { AuthSession } from '../auth.types.js';

const allowAll: RequestHandler = (_req, _res, next) => next();

function createApp(service: AuthService, allowedOrigins?: string[]) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.set('trust proxy', 1);
  // errorHandler logs 5xx errors through req.log.
  app.use((req, _res, next) => {
    req.log = { error: vi.fn() } as unknown as typeof req.log;
    next();
  });
  app.use(
    '/auth',
    createAuthRouter(
      createAuthController(service),
      createLoginRateLimiter(),
      allowAll,
      allowedOrigins,
    ),
  );
  app.use(errorHandler);

  return app;
}

function buildService(overrides: Partial<AuthService> = {}): AuthService {
  return { login: vi.fn(), refresh: vi.fn(), logout: vi.fn(), ...overrides };
}

function buildSession(overrides: Partial<AuthSession> = {}): AuthSession {
  return {
    accessToken: 'signed-access-token',
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    refreshToken: 'opaque-refresh-token',
    refreshExpiresAt: new Date('2030-01-01T00:00:00.000Z'),
    user: {
      id: 'user-1',
      username: 'staff',
      email: 'staff@naticake.test',
      name: 'Staff Member',
      role: { id: 'role-1', name: 'Kitchen', systemRole: null },
    },
    ...overrides,
  };
}

const loginInput = { username: 'staff', password: 'Password123!' };
const REFRESH_COOKIE = `${REFRESH_COOKIE_NAME}=old-refresh-token`;
const ALLOWED_ORIGIN = 'https://naticake.example';

const failingLogin = () => vi.fn().mockRejectedValue(authErrors.invalidCredentials());

async function failLogins(
  app: express.Express,
  times: number,
  headers: Record<string, string> = {},
) {
  for (let attempt = 0; attempt < times; attempt += 1) {
    const response = await request(app).post('/auth/login').set(headers).send(loginInput);

    expect(response.status).toBe(401);
  }
}

describe('POST /auth/login', () => {
  it('answers 200 with the session and sets the refresh cookie', async () => {
    const session = buildSession();
    const service = buildService({ login: vi.fn().mockResolvedValue(session) });

    const response = await request(createApp(service)).post('/auth/login').send(loginInput);

    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
      user: session.user,
    });

    const cookies = response.headers['set-cookie'];
    expect(cookies).toHaveLength(1);
    expect(cookies?.[0]).toContain(`${REFRESH_COOKIE_NAME}=${session.refreshToken}`);
    expect(cookies?.[0]).toContain('HttpOnly');
    expect(cookies?.[0]).toContain('Secure');
    expect(cookies?.[0]).toContain('SameSite=Strict');
    expect(cookies?.[0]).toContain(`Path=${REFRESH_COOKIE_PATH}`);
    expect(cookies?.[0]).toContain(`Max-Age=${REFRESH_TOKEN_TTL_SECONDS}`);
  });

  it('never sends the refresh token in the body', async () => {
    const session = buildSession();
    const service = buildService({ login: vi.fn().mockResolvedValue(session) });

    const response = await request(createApp(service)).post('/auth/login').send(loginInput);

    expect(JSON.stringify(response.body)).not.toContain(session.refreshToken);
  });

  it('normalizes the username before calling the service', async () => {
    const service = buildService({ login: vi.fn().mockResolvedValue(buildSession()) });

    await request(createApp(service))
      .post('/auth/login')
      .send({ username: '  STAFF  ', password: 'Password123!' });

    expect(service.login).toHaveBeenCalledWith(loginInput);
  });

  it('answers 422 with field errors for an invalid request', async () => {
    const service = buildService();

    const response = await request(createApp(service))
      .post('/auth/login')
      .send({ username: '', password: '' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');

    const fields = response.body.error.details.map((detail: { field: string }) => detail.field);
    expect(fields).toEqual(expect.arrayContaining(['username', 'password']));
    expect(service.login).not.toHaveBeenCalled();
  });

  it('rejects unknown fields and oversized passwords', async () => {
    const service = buildService();
    const app = createApp(service);

    const unknownField = await request(app)
      .post('/auth/login')
      .send({ ...loginInput, remember: true });
    const hugePassword = await request(app)
      .post('/auth/login')
      .send({ ...loginInput, password: 'a'.repeat(129) });

    expect(unknownField.status).toBe(422);
    expect(hugePassword.status).toBe(422);
    expect(service.login).not.toHaveBeenCalled();
  });

  it('does not require a minimum password length, so older accounts can sign in', async () => {
    const service = buildService({ login: vi.fn().mockResolvedValue(buildSession()) });

    const response = await request(createApp(service))
      .post('/auth/login')
      .send({ ...loginInput, password: 'short' });

    expect(response.status).toBe(200);
  });
});

describe('login rate limit', () => {
  const { limit } = LOGIN_RATE_LIMIT;

  it('allows the failed attempts up to the limit and blocks the next one', async () => {
    const service = buildService({ login: failingLogin() });
    const app = createApp(service);

    await failLogins(app, limit);
    const blocked = await request(app).post('/auth/login').send(loginInput);

    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    expect(blocked.body.error).toMatchObject({
      code: 'TOO_MANY_LOGIN_ATTEMPTS',
      message: 'Demasiados intentos',
    });
    expect(service.login).toHaveBeenCalledTimes(limit);
  });

  it('uses the client IP from X-Forwarded-For when the proxy is trusted', async () => {
    const app = createApp(buildService({ login: failingLogin() }));
    const client = { 'X-Forwarded-For': '203.0.113.10' };

    await failLogins(app, limit, client);

    const blocked = await request(app).post('/auth/login').set(client).send(loginInput);
    const otherClient = await request(app)
      .post('/auth/login')
      .set('X-Forwarded-For', '203.0.113.11')
      .send(loginInput);

    expect(blocked.status).toBe(429);
    expect(otherClient.status).toBe(401);
  });

  it('keeps IP and username as separate limiter keys', async () => {
    const app = createApp(buildService({ login: failingLogin() }));

    await failLogins(app, limit);
    const otherUser = await request(app)
      .post('/auth/login')
      .send({ ...loginInput, username: 'another' });

    expect(otherUser.status).toBe(401);
    expect(otherUser.headers['retry-after']).toBeUndefined();
  });

  it('caps failed attempts per username even when every request comes from another IP', async () => {
    const { limit: accountLimit } = LOGIN_ACCOUNT_RATE_LIMIT;
    const app = createApp(buildService({ login: failingLogin() }));

    for (let attempt = 0; attempt < accountLimit; attempt += 1) {
      await failLogins(app, 1, { 'X-Forwarded-For': `203.0.113.${attempt + 1}` });
    }
    const blocked = await request(app)
      .post('/auth/login')
      .set('X-Forwarded-For', '198.51.100.1')
      .send(loginInput);

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_LOGIN_ATTEMPTS');
  });

  it('does not count successful requests against the failed attempts', async () => {
    const service = buildService({
      login: vi
        .fn()
        .mockResolvedValueOnce(buildSession())
        .mockRejectedValue(authErrors.invalidCredentials()),
    });
    const app = createApp(service);

    expect((await request(app).post('/auth/login').send(loginInput)).status).toBe(200);
    await failLogins(app, limit);

    expect((await request(app).post('/auth/login').send(loginInput)).status).toBe(429);
  });
});

describe('POST /auth/refresh', () => {
  it('refreshes from the HttpOnly cookie and rotates it', async () => {
    const session = buildSession({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
    const service = buildService({ refresh: vi.fn().mockResolvedValue(session) });

    const response = await request(createApp(service))
      .post('/auth/refresh')
      .set('Cookie', REFRESH_COOKIE);

    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.status).toBe(200);
    expect(service.refresh).toHaveBeenCalledWith('old-refresh-token');
    expect(response.body).toEqual({
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
      user: session.user,
    });
    expect(response.headers['set-cookie']).toHaveLength(1);
    expect(response.headers['set-cookie']?.[0]).toContain(
      `${REFRESH_COOKIE_NAME}=new-refresh-token`,
    );
  });

  it('answers 401 when the refresh cookie is missing', async () => {
    const service = buildService({
      refresh: vi.fn().mockRejectedValue(authErrors.invalidRefreshToken()),
    });

    const response = await request(createApp(service)).post('/auth/refresh');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_REFRESH_TOKEN');
    expect(service.refresh).toHaveBeenCalledWith('');
  });

  it('hides unexpected failures behind INTERNAL_ERROR', async () => {
    const service = buildService({
      refresh: vi.fn().mockRejectedValue(new Error('database down')),
    });

    const response = await request(createApp(service))
      .post('/auth/refresh')
      .set('Cookie', REFRESH_COOKIE);

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(response.body)).not.toContain('database down');
  });
});

describe('origin guard', () => {
  const refreshFrom = (app: express.Express, origin?: string) => {
    const req = request(app).post('/auth/refresh').set('Cookie', REFRESH_COOKIE);

    return origin === undefined ? req : req.set('Origin', origin);
  };

  const buildRefreshService = () =>
    buildService({ refresh: vi.fn().mockResolvedValue(buildSession()) });

  it('accepts an origin on the default local list', async () => {
    const service = buildRefreshService();

    const response = await refreshFrom(createApp(service), 'http://localhost:5173');

    expect(response.status).toBe(200);
    expect(service.refresh).toHaveBeenCalledTimes(1);
  });

  it('accepts an origin from the injected list', async () => {
    const response = await refreshFrom(
      createApp(buildRefreshService(), [ALLOWED_ORIGIN]),
      ALLOWED_ORIGIN,
    );

    expect(response.status).toBe(200);
  });

  it('replaces the local defaults when a list is injected', async () => {
    const service = buildRefreshService();

    const response = await refreshFrom(
      createApp(service, [ALLOWED_ORIGIN]),
      'http://localhost:5173',
    );

    expect(response.status).toBe(403);
    expect(service.refresh).not.toHaveBeenCalled();
  });

  it('rejects an unexpected origin with the standard error', async () => {
    const service = buildRefreshService();

    const response = await refreshFrom(createApp(service), 'https://evil.example');

    expect(response.status).toBe(403);
    expect(response.body.error).toMatchObject({
      code: 'FORBIDDEN_ORIGIN',
      message: 'Origen no permitido',
    });
    expect(service.refresh).not.toHaveBeenCalled();
  });

  it.each(['null', 'not a url', 'https://naticake.example.evil.test'])(
    'answers 403, not 500, for the origin "%s"',
    async (origin) => {
      const service = buildRefreshService();

      const response = await refreshFrom(createApp(service, [ALLOWED_ORIGIN]), origin);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN_ORIGIN');
      expect(service.refresh).not.toHaveBeenCalled();
    },
  );

  it('lets a request without Origin through (non-browser clients)', async () => {
    const response = await refreshFrom(createApp(buildRefreshService()));

    expect(response.status).toBe(200);
  });

  it('applies to logout as well', async () => {
    const service = buildService();

    const response = await request(createApp(service))
      .post('/auth/logout')
      .set('Origin', 'https://evil.example')
      .set('Cookie', REFRESH_COOKIE);

    expect(response.status).toBe(403);
    expect(service.logout).not.toHaveBeenCalled();
  });
});
