import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createLogger } from '../logger/create-logger.js';
import { errorHandler } from '../errors/error-handler.js';
import { requestContext } from './request-context.js';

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
  app.use(requestContext(logger));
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

  return { app, completedLogs };
}

describe('requestContext logging', () => {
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

  it('drops the query string from the logged path', async () => {
    const { app, completedLogs } = buildApp();
    await request(app).get('/items?token=super-secret');
    const [entry] = await completedLogs();
    expect(entry.path).toBe('/items');
    expect(JSON.stringify(entry)).not.toContain('super-secret');
  });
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
  app.use(requestContext(logger));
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
