import express from 'express';
import request from 'supertest';
import { expect, it } from 'vitest';
import { requestContext } from './request-context.js';
import { createLogger } from '../logger/create-logger.js';
import { errorHandler } from '../errors/error-handler.js';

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
