import express, { type Request } from 'express';
import type { Logger } from 'pino';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../errors/error-handler.js';
import {
  clientIp,
  createGlobalRateLimiter,
  createRouteRateLimiter,
  GLOBAL_RATE_LIMIT,
  GLOBAL_RATE_LIMIT_ERROR_CODE,
  TOO_MANY_REQUESTS_MESSAGE,
} from '../rate-limit.js';

/** Reaching the global limit takes hundreds of requests. */
const MANY_REQUESTS_TIMEOUT_MS = 20_000;

const ROUTE_LIMIT = 2;
const ROUTE_CONFIG = {
  windowMs: 60_000,
  limit: ROUTE_LIMIT,
  errorCode: 'TOO_MANY_TEST_ATTEMPTS',
  message: 'Demasiados intentos de prueba',
} as const;

function buildApp(limiter: express.RequestHandler) {
  const app = express();
  app.use((req, _res, next) => {
    req.id = 'test-request-id';
    req.log = { error: vi.fn() } as unknown as Logger;
    next();
  });
  app.use(limiter);
  app.get('/ok', (_req, res) => {
    res.status(200).json({});
  });
  app.get('/fail', (_req, res) => {
    res.status(401).json({});
  });
  app.get('/health', (_req, res) => {
    res.status(200).json({});
  });
  app.use(errorHandler);
  return app;
}

async function hit(app: express.Express, path: string, times: number) {
  const statuses: number[] = [];
  for (let i = 0; i < times; i += 1) {
    statuses.push((await request(app).get(path)).status);
  }
  return statuses;
}

describe('createRouteRateLimiter', () => {
  it('answers 429 with the standard error envelope once the limit is exceeded', async () => {
    const app = buildApp(
      createRouteRateLimiter({ ...ROUTE_CONFIG, skipSuccessfulRequests: false }),
    );

    await hit(app, '/ok', ROUTE_LIMIT);
    const res = await request(app).get('/ok');

    expect(res.status).toBe(429);
    expect(res.body.error).toMatchObject({
      code: ROUTE_CONFIG.errorCode,
      message: ROUTE_CONFIG.message,
      requestId: 'test-request-id',
    });
  });

  it('does not count successful requests by default', async () => {
    const app = buildApp(createRouteRateLimiter(ROUTE_CONFIG));

    const statuses = await hit(app, '/ok', ROUTE_LIMIT + 3);

    expect(statuses.every((status) => status === 200)).toBe(true);
  });

  it('counts failed requests by default', async () => {
    const app = buildApp(createRouteRateLimiter(ROUTE_CONFIG));

    const statuses = await hit(app, '/fail', ROUTE_LIMIT + 1);

    expect(statuses).toEqual([401, 401, 429]);
  });

  it('keeps one counter per key from keyGenerator', async () => {
    const app = buildApp(
      createRouteRateLimiter({
        ...ROUTE_CONFIG,
        skipSuccessfulRequests: false,
        keyGenerator: (req: Request) => req.header('x-test-key') ?? 'none',
      }),
    );
    const get = (key: string) => request(app).get('/ok').set('x-test-key', key);

    await get('a');
    await get('a');

    expect((await get('a')).status).toBe(429);
    expect((await get('b')).status).toBe(200);
  });

  it('honors a custom skip function', async () => {
    const app = buildApp(
      createRouteRateLimiter({
        ...ROUTE_CONFIG,
        skipSuccessfulRequests: false,
        skip: (req) => req.path === '/ok',
      }),
    );

    const statuses = await hit(app, '/ok', ROUTE_LIMIT + 2);

    expect(statuses.every((status) => status === 200)).toBe(true);
  });
});

describe('createGlobalRateLimiter', () => {
  it(
    'counts every request and answers 429 with the global code after the limit',
    { timeout: MANY_REQUESTS_TIMEOUT_MS },
    async () => {
      const app = buildApp(createGlobalRateLimiter());

      const statuses = await hit(app, '/ok', GLOBAL_RATE_LIMIT.limit);
      const res = await request(app).get('/ok');

      expect(statuses.every((status) => status === 200)).toBe(true);
      expect(res.status).toBe(429);
      expect(res.body.error).toMatchObject({
        code: GLOBAL_RATE_LIMIT_ERROR_CODE,
        message: TOO_MANY_REQUESTS_MESSAGE,
      });
    },
  );

  it(
    'never limits /health, so deployment probes do not get a 429',
    { timeout: MANY_REQUESTS_TIMEOUT_MS },
    async () => {
      const app = buildApp(createGlobalRateLimiter());

      const statuses = await hit(app, '/health', GLOBAL_RATE_LIMIT.limit + 5);

      expect(statuses.every((status) => status === 200)).toBe(true);
    },
  );
});

describe('clientIp', () => {
  it('uses req.ip when present', () => {
    const req = { ip: '203.0.113.5', socket: { remoteAddress: '198.51.100.9' } } as Request;

    expect(clientIp(req)).toBe('203.0.113.5');
  });

  it('falls back to the socket address when req.ip is missing', () => {
    const req = { ip: undefined, socket: { remoteAddress: '198.51.100.9' } } as unknown as Request;

    expect(clientIp(req)).toBe('198.51.100.9');
  });

  it('never throws when no address is available', () => {
    const req = { ip: undefined, socket: { remoteAddress: undefined } } as unknown as Request;

    expect(typeof clientIp(req)).toBe('string');
  });
});
