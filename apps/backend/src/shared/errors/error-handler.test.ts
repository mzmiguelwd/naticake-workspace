import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { requestContext } from '../http/request-context.js';
import { createLogger } from '../logger/create-logger.js';
import { AppError } from './app-error.js';
import { errorHandler, notFoundHandler } from './error-handler.js';

function buildApp(jsonLimit = '100kb') {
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
  app.use(express.json({ limit: jsonLimit }));

  app.get('/boom-app', () => {
    throw new AppError('PRODUCT_UNAVAILABLE', 422, 'Producto no disponible', { productId: 'p-1' });
  });
  app.get('/boom-unknown', () => {
    throw new Error('internal database secret');
  });
  app.get('/boom-415', () => {
    throw Object.assign(new Error('unsupported media type'), { status: 415 });
  });
  app.get('/boom-after-headers', (_req, res) => {
    res.status(200).write('partial');
    throw new Error('failure after the response started');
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
    expect(errorLog, 'expected an error-level log with an err field').toBeDefined();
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

  it('does not log a 4xx as an error-level line', async () => {
    const { app, lines } = buildApp();
    await request(app).get('/does-not-exist');
    const errorLogs = lines.map((l) => JSON.parse(l)).filter((l) => l.level >= 50);
    expect(errorLogs).toHaveLength(0);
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

  it('answers 413 when the JSON body exceeds the limit', async () => {
    const { app } = buildApp('1kb');
    const response = await request(app)
      .post('/validate')
      .send({ quantity: 1, padding: 'x'.repeat(5_000) });
    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('keeps the status of other 4xx errors and flattens the code to BAD_REQUEST', async () => {
    const { app } = buildApp();
    const response = await request(app).get('/boom-415');
    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe('BAD_REQUEST');
  });

  it('does not try to write a second response when headers were already sent', async () => {
    const { app } = buildApp();
    // The response was already started with a 200, so the error must not change it.
    const response = await request(app)
      .get('/boom-after-headers')
      .catch((error: unknown) => error);
    const status = (response as { status?: number }).status;
    // Either the client sees the original 200, or the aborted connection rejects.
    // In no case may the error handler turn it into a 500 body.
    expect(status === undefined || status === 200).toBe(true);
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
