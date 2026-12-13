import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { errorHandler } from '../../errors/error-handler.js';
import { createLogger } from '../../logger/create-logger.js';
import { requestLogging } from '../request-logging.js';

function buildApp() {
  const lines: string[] = [];
  const logger = createLogger({
    level: 'debug',
    destination: {
      write: (chunk: string) => {
        lines.push(chunk);
      },
    },
  });

  const app = express();
  app.use(requestLogging(logger, ['/test-phones', '/api/test-phones']));
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/items', (_req, res) => {
    res.json({});
  });
  app.get('/failing', (_req, res) => {
    res.status(503).json({});
  });

  // The 'finish' event can fire just after the client receives the response.
  const completedLogs = async () => {
    await new Promise((resolve) => setImmediate(resolve));
    return lines
      .map((line) => JSON.parse(line))
      .filter((entry) => entry.msg === 'request completed');
  };

  return { app, completedLogs, lines };
}

describe('requestLogging', () => {
  it('logs a healthy /health at debug level so it does not flood production logs', async () => {
    const { app, completedLogs } = buildApp();
    await request(app).get('/health');
    const [entry] = await completedLogs();
    expect(entry.level).toBe(20); // debug
    expect(entry.path).toBe('/health');
  });

  it('logs a normal request at info level', async () => {
    const { app, completedLogs } = buildApp();
    await request(app).get('/items');
    const [entry] = await completedLogs();
    expect(entry.level).toBe(30); // info
    expect(entry.status).toBe(200);
  });

  it('logs a 4xx at warn level and a 5xx at error level', async () => {
    const { app, completedLogs } = buildApp();
    await request(app).get('/missing');
    await request(app).get('/failing');
    const [clientError, serverError] = await completedLogs();
    expect(clientError.level).toBe(40); // warn
    expect(serverError.level).toBe(50); // error
  });

  it('logs how many proxies forwarded the request, never the addresses', async () => {
    const { app, completedLogs } = buildApp();
    await request(app).get('/items').set('X-Forwarded-For', '203.0.113.7, 198.51.100.2');
    await request(app).get('/items');
    const [forwarded, direct] = await completedLogs();
    expect(forwarded.forwardedHops).toBe(2);
    expect(JSON.stringify(forwarded)).not.toContain('203.0.113.7');
    expect(direct.forwardedHops).toBeUndefined();
  });

  it('drops the query string from the logged path', async () => {
    const { app, completedLogs } = buildApp();
    await request(app).get('/items?token=super-secret');
    const [entry] = await completedLogs();
    expect(entry.path).toBe('/items');
    expect(JSON.stringify(entry)).not.toContain('super-secret');
  });

  it('correlates independent and concurrent requests using internal UUIDs', async () => {
    const lines: string[] = [];
    const logger = createLogger({
      level: 'info',
      destination: {
        write: (line: string) => {
          lines.push(line);
        },
      },
    });
    const app = express();
    app.use(requestLogging(logger, ['/test-phones', '/api/test-phones']));
    app.get('/fail', async (req) => {
      await Promise.resolve();
      req.log.info({ phone: '573001234567' }, 'business event');
      throw new Error('phone 573001234567');
    });
    app.use(errorHandler);
    const first = await request(app).get('/fail').set('X-Request-Id', 'client-request');
    const concurrent = await Promise.all(
      ['client-request', '573001234567', '<unsafe>'].map((id) =>
        request(app).get('/fail').set('X-Request-Id', id),
      ),
    );
    const responses = [first, ...concurrent];
    const ids = responses.map((response) => response.headers['x-request-id']);
    expect(new Set(ids).size).toBe(4);
    for (const response of responses) {
      const id = response.headers['x-request-id'];
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(response.body.error.requestId).toBe(id);
      const records = lines
        .map((line) => JSON.parse(line))
        .filter((record) => record.requestId === id);
      expect(records).toHaveLength(3);
      expect(records.map((record) => record.msg)).toContain('request completed');
    }
    expect(lines.join('')).not.toContain('573001234567');
    expect(lines.join('')).not.toContain('client-request');
  });
});

describe('path privacy regressions', () => {
  it.each([
    ['/test-phones/12345678', '/test-phones/[REDACTED]'],
    ['/test-phones/+12%20345%20678', '/test-phones/[REDACTED]'],
    ['/api/test-phones/12345678', '/api/test-phones/[REDACTED]'],
    ['/test-phones%2F12345678', '/test-phones/[REDACTED]'],
    ['/test-phones%2f12345678', '/test-phones/[REDACTED]'],
    ['/api%2Ftest-phones%2F12345678', '/api/test-phones/[REDACTED]'],
    ['/test-phones%252F12345678', '/test-phones/[REDACTED]'],
    ['/test%2Dphones/12345678', '/test-phones/[REDACTED]'],
    ['/TEST-PHONES/12345678', '/TEST-PHONES/[REDACTED]'],
    ['/test-phones/12345678%ZZ', '/test-phones/[REDACTED]'],
    ['/test-phones%ZZ12345678', '/test-phones/[REDACTED]'],
    ['/test-phones%3Fphone=12345678', '/test-phones/[REDACTED]'],
    ['/test-phones%5C12345678', '/test-phones/[REDACTED]'],
    ['/test-phones/%E0%A4%A12345678', '/test-phones/[REDACTED]'],
    ['/test-phones/123456789012345?label=private-label', '/test-phones/[REDACTED]'],
  ])('redacts invalid URL %s in every emitted record', async (url, expectedPath) => {
    const { app, completedLogs, lines } = buildApp();
    app.use(errorHandler);
    const response = await request(app).get(url).set('X-Request-Id', '12345678');
    expect(response.status).toBe(404);
    const records = await completedLogs();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      path: expectedPath,
      status: 404,
      level: 40,
      requestId: response.headers['x-request-id'],
    });
    expect(records[0].requestId).toMatch(/^[0-9a-f-]{36}$/);
    const output = lines.join('');
    for (const sensitive of ['12345678', '12%20345%20678', 'private-label'])
      expect(output).not.toContain(sensitive);
  });

  it.each([
    '/test-phones',
    '/test-phones/',
    '/api/test-phones',
    '/health',
    '/items',
    '/test-phones-help',
    '/other/test-phones-help',
  ])('preserves static path %s and correlation', async (path) => {
    const { app, completedLogs } = buildApp();
    const response = await request(app).get(path);
    const [record] = await completedLogs();
    expect(record.path).toBe(path);
    expect(record.requestId).toBe(response.headers['x-request-id']);
  });

  it('redacts a valid parameterized route without changing Express routing or errors', async () => {
    const { app, completedLogs, lines } = buildApp();
    app.get('/test-phones/:phone', (req, res) => {
      expect(req.params.phone).toBe('+12 345 678');
      res.status(204).end();
    });
    app.use(errorHandler);
    const valid = await request(app).get('/test-phones/+12%20345%20678');
    expect(valid.status).toBe(204);
    const malformed = await request(app).get('/test-phones/12345678%ZZ');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.requestId).toBe(malformed.headers['x-request-id']);
    const records = await completedLogs();
    expect(records.map((entry) => entry.path)).toEqual([
      '/test-phones/[REDACTED]',
      '/test-phones/[REDACTED]',
    ]);
    expect(records.map((entry) => entry.requestId)).toEqual([
      valid.headers['x-request-id'],
      malformed.headers['x-request-id'],
    ]);
    expect(lines.join('')).not.toContain('12345678');
    expect(lines.join('')).not.toContain('12%20345%20678');
  });
});
