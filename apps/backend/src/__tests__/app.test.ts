/**
 * @fileoverview HTTP-level tests of the application wiring: middleware order, security
 * headers, body limits, static images and the global rate limiter.
 * Each module's own behavior is tested in its module folder.
 * @module app.test
 */

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type AppDependencies, createApp } from '../app.js';
import { GLOBAL_RATE_LIMIT } from '../shared/http/rate-limit.js';
import { createLogger } from '../shared/logger/create-logger.js';

/** Reaching the global limit takes hundreds of requests. */
const MANY_REQUESTS_TIMEOUT_MS = 20_000;

const silentLogger = createLogger({ level: 'silent' });

interface LogRecord {
  requestId?: string;
  err?: { stack?: string };
}

function buildApp(overrides: Partial<AppDependencies> = {}) {
  return createApp({
    checkDatabase: async () => undefined,
    logger: silentLogger,
    version: 'test',
    ...overrides,
  });
}

/** A logger that keeps every line in memory so a test can inspect what would be written. */
function createCapturingLogger() {
  const lines: string[] = [];
  const logger = createLogger({
    level: 'debug',
    destination: {
      write: (line: string) => {
        lines.push(line);
      },
    },
  });
  return { logger, lines };
}

function parseLogLines(lines: string[]): LogRecord[] {
  return lines.map((line) => JSON.parse(line) as LogRecord);
}

afterEach(() => {
  vi.useRealTimers();
});

describe('trusted proxy configuration', () => {
  it.each([
    [1, 1],
    [undefined, 0],
  ])('given trustProxyHops %s, Express trusts %s hops', (configured, expected) => {
    const app = buildApp({ trustProxyHops: configured });

    expect(app.get('trust proxy')).toBe(expected);
  });
});

describe('GET /health', () => {
  it('responds with 200 and the running version when the database is responsive', async () => {
    const response = await request(buildApp()).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', version: 'test' });
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  // The deploy workflow treats a non-2xx /health as "not live yet".
  it('responds with 503 without leaking the failure, and logs it correlated and masked', async () => {
    const { logger, lines } = createCapturingLogger();
    const app = buildApp({
      logger,
      version: 'commit-test',
      checkDatabase: async () => {
        throw new Error('database phone 573001234567');
      },
    });

    const response = await request(app).get('/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded', version: 'commit-test' });
    expect(JSON.stringify(response.body)).not.toContain('database phone');

    const records = parseLogLines(lines);
    expect(records.every((record) => record.requestId === response.headers['x-request-id'])).toBe(
      true,
    );
    expect(records.some((record) => record.err?.stack)).toBe(true);
    expect(lines.join('')).not.toContain('573001234567');
  });

  // Only setTimeout/clearTimeout are faked so the real HTTP I/O keeps working.
  it('responds with 503 when the database does not answer within 3 seconds', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    // Resolves once the handler has called the check, so its 3 s timer is already registered.
    let markCheckStarted!: () => void;
    const checkStarted = new Promise<void>((resolve) => {
      markCheckStarted = resolve;
    });
    const app = buildApp({
      checkDatabase: () => {
        markCheckStarted();
        return new Promise<void>(() => {});
      },
    });

    // `.then` sends the request without waiting for its response yet.
    const pending = request(app)
      .get('/health')
      .then((response) => response);
    await checkStarted;
    await vi.advanceTimersByTimeAsync(3_000);
    const response = await pending;

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded', version: 'test' });
  });
});

describe('unknown routes', () => {
  it('responds with 404 and the stable NOT_FOUND error body', async () => {
    const response = await request(buildApp()).get('/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.message).toBe('Ruta no encontrada');
    expect(response.body.error.requestId).toBeTruthy();
  });
});

describe('security headers', () => {
  it('hides the Express version and sets the helmet headers', async () => {
    const response = await request(buildApp()).get('/health');

    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
  });

  // The browser only talks to its own origin (proxy), so the API must never opt in to CORS.
  it('does not send CORS headers, not even for a preflight request', async () => {
    const app = buildApp();

    const simple = await request(app).get('/health').set('Origin', 'http://evil.example');
    const preflight = await request(app)
      .options('/health')
      .set('Origin', 'http://evil.example')
      .set('Access-Control-Request-Method', 'GET');

    expect(simple.headers['access-control-allow-origin']).toBeUndefined();
    expect(preflight.headers['access-control-allow-origin']).toBeUndefined();
    expect(preflight.headers['access-control-allow-methods']).toBeUndefined();
  });
});

describe('body parsing', () => {
  it('rejects an oversized body with a correlated 413', async () => {
    const response = await request(buildApp())
      .post('/unknown')
      .send({ value: 'x'.repeat(1024 * 1024) });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    expect(response.body.error.requestId).toBe(response.headers['x-request-id']);
  });

  it('rejects malformed JSON with a correlated 400', async () => {
    const response = await request(buildApp())
      .post('/unknown')
      .set('Content-Type', 'application/json')
      .send('{bad');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
    expect(response.body.error.requestId).toBe(response.headers['x-request-id']);
  });

  // The body is parsed before authorization, so the larger product limit is visible
  // through a 401 (parsed, then rejected) instead of a 413.
  it('accepts a product image payload above the default limit', async () => {
    const image = `data:image/png;base64,${'A'.repeat(4 * 1024 * 1024)}`;

    const response = await request(buildApp()).post('/products').send({ image });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe('local product images', () => {
  it('serves them through the API proxy path', async () => {
    const imageDirectory = await mkdtemp(path.join(os.tmpdir(), 'naticake-static-images-'));
    const filename = 'product-test.png';
    await writeFile(path.join(imageDirectory, filename), Buffer.from([0, 1, 2, 3]));
    const app = buildApp({ localImageDirectory: imageDirectory });

    try {
      const response = await request(app).get(`/uploads/${filename}`);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('image/png');
      expect(Array.from(response.body as Buffer)).toEqual([0, 1, 2, 3]);
    } finally {
      await rm(imageDirectory, { recursive: true, force: true });
    }
  });
});

describe('access log privacy', () => {
  it.each(['customers', 'test-phones'])(
    'masks the phone number in the access log of /%s',
    async (segment) => {
      const { logger, lines } = createCapturingLogger();

      await request(buildApp({ logger })).get(`/${segment}/573001234567`);

      expect(lines.length).toBeGreaterThan(0);
      expect(lines.join('')).not.toContain('573001234567');
    },
  );
});

describe('global rate limit', () => {
  it(
    'answers 429 with the standard envelope and Retry-After once the limit is exceeded',
    { timeout: MANY_REQUESTS_TIMEOUT_MS },
    async () => {
      const app = buildApp();

      await Promise.all(
        Array.from({ length: GLOBAL_RATE_LIMIT.limit }, () => request(app).get('/does-not-exist')),
      );
      const blocked = await request(app).get('/does-not-exist');

      expect(blocked.status).toBe(429);
      expect(blocked.headers['retry-after']).toBeDefined();
      expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
      expect(blocked.body.error.requestId).toBe(blocked.headers['x-request-id']);
    },
  );

  it('never rate limits /health', { timeout: MANY_REQUESTS_TIMEOUT_MS }, async () => {
    const app = buildApp();

    await Promise.all(
      Array.from({ length: GLOBAL_RATE_LIMIT.limit + 10 }, () => request(app).get('/health')),
    );

    expect((await request(app).get('/health')).status).toBe(200);
  });
});
