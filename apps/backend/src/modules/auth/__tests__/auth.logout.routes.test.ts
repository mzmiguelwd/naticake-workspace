import cookieParser from 'cookie-parser';
import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { REFRESH_COOKIE_NAME, REFRESH_COOKIE_PATH } from '../auth.constants.js';
import { createAuthController } from '../auth.controller.js';
import { createLoginRateLimiter } from '../auth.rate-limit.js';
import { createAuthRouter } from '../auth.routes.js';
import type { AuthService } from '../auth.service.js';

const allowAll: RequestHandler = (_req, _res, next) => next();

function createApp(service: AuthService, allowedOrigins?: string[]) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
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

const buildService = (): AuthService => ({
  login: vi.fn(),
  refresh: vi.fn(),
  logout: vi.fn().mockResolvedValue(undefined),
});

describe('POST /auth/logout', () => {
  it('revokes the current refresh token and deletes the cookie with the same attributes', async () => {
    const service = buildService();

    const response = await request(createApp(service))
      .post('/auth/logout')
      .set('Cookie', `${REFRESH_COOKIE_NAME}=current-token`);

    expect(response.status).toBe(204);
    expect(service.logout).toHaveBeenCalledWith('current-token');

    const cookie = response.headers['set-cookie']?.[0];
    expect(cookie).toContain(`${REFRESH_COOKIE_NAME}=;`);
    expect(cookie).toContain(`Path=${REFRESH_COOKIE_PATH}`);
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Strict');
  });

  it('is idempotent when there is no cookie', async () => {
    const service = buildService();

    const response = await request(createApp(service)).post('/auth/logout');

    expect(response.status).toBe(204);
    expect(service.logout).toHaveBeenCalledWith('');
  });

  it('rejects an unexpected origin without revoking anything', async () => {
    const service = buildService();

    const response = await request(createApp(service))
      .post('/auth/logout')
      .set('Origin', 'https://evil.example')
      .set('Cookie', `${REFRESH_COOKIE_NAME}=current-token`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN_ORIGIN');
    expect(service.logout).not.toHaveBeenCalled();
  });
});
