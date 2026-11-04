import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createAuthController } from '../auth.controller.js';
import { createLoginRateLimiter } from '../auth.rate-limit.js';
import { createAuthRouter } from '../auth.routes.js';
import type { AuthService } from '../auth.service.js';

function createApp(service: AuthService, allowedOrigins?: string[]) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(
    '/auth',
    createAuthRouter(createAuthController(service), createLoginRateLimiter(), allowedOrigins),
  );
  app.use(errorHandler);
  return app;
}

const buildService = () =>
  ({
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
  }) satisfies AuthService;

describe('POST /auth/logout', () => {
  it('revokes the current refresh token and deletes the cookie with the same attributes', async () => {
    const service = buildService();

    const response = await request(createApp(service))
      .post('/auth/logout')
      .set('Cookie', 'refreshToken=current-token');

    expect(response.status).toBe(204);
    expect(service.logout).toHaveBeenCalledWith('current-token');
    const cookie = response.headers['set-cookie']?.[0];
    expect(cookie).toContain('refreshToken=;');
    expect(cookie).toContain('Path=/api/auth');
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
      .set('Cookie', 'refreshToken=current-token');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN_ORIGIN');
    expect(service.logout).not.toHaveBeenCalled();
  });
});
