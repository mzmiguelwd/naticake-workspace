import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { requestContext } from '../http/request-context.js';
import { createLogger } from '../logger/create-logger.js';
import { AppError } from './app-error.js';
import { errorHandler, notFoundHandler } from './error-handler.js';

function buildApp() {
  const lines: string[] = [];
  const logger = createLogger({
    level: 'info',
    destination: {
      write: (chunk: string) => {
        lines.push(chunk);
      },
    },
  });

  const app = express();
  app.use(requestContext(logger));
  app.use(express.json());

  app.get('/boom-app', () => {
    throw new AppError('PRODUCT_UNAVAILABLE', 422, 'Producto no disponible', { productId: 'p-1' });
  });
  app.get('/boom-unknown', () => {
    throw new Error('internal database secret');
  });
  app.post('/validate', (req, res) => {
    z.object({ quantity: z.number().int().min(1) }).parse(req.body);
    res.json({ ok: true });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return { app, lines };
}

describe('error handling', () => {
  it('turns an AppError into a response with its code and status', async () => {
    const { app } = buildApp();
    const response = await request(app).get('/boom-app');

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('PRODUCT_UNAVAILABLE');
    expect(response.body.error.details).toEqual({ productId: 'p-1' });
    expect(response.body.error.requestId).toBe(response.headers['x-request-id']);
  });

  it('answers a generic 500 without leaking details and logs it with the same requestId', async () => {
    const { app, lines } = buildApp();
    const response = await request(app).get('/boom-unknown');

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(response.body)).not.toContain('internal database secret');
    expect(JSON.stringify(response.body)).not.toContain('at ');

    const requestId = response.headers['x-request-id'];
    const errorLog = lines.map((l) => JSON.parse(l)).find((l) => l.level === 50 && l.err);
    expect(errorLog.requestId).toBe(requestId);
    expect(errorLog.err.message).toContain('internal database secret');
    expect(errorLog.err.stack).toBeTruthy();
  });

  it('answers 422 with per-field details on validation errors (Zod)', async () => {
    const { app } = buildApp();
    const response = await request(app).post('/validate').send({ quantity: 0 });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].field).toBe('quantity');
  });

  it('answers 404 on unknown routes', async () => {
    const { app } = buildApp();
    const response = await request(app).get('/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('answers 400 on invalid JSON', async () => {
    const { app } = buildApp();
    const response = await request(app)
      .post('/validate')
      .set('Content-Type', 'application/json')
      .send('{ this is not json');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('reuses a valid X-Request-Id and replaces an unsafe one', async () => {
    const { app } = buildApp();

    const valid = await request(app).get('/does-not-exist').set('X-Request-Id', 'req-abc12345');
    expect(valid.headers['x-request-id']).toBe('req-abc12345');

    const unsafe = await request(app)
      .get('/does-not-exist')
      .set('X-Request-Id', 'not valid <script>');
    expect(unsafe.headers['x-request-id']).not.toBe('not valid <script>');
    expect(unsafe.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});
