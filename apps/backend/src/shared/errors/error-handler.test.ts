import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { requestContext } from '../http/request-context.js';
import { createLogger } from '../logger/logger.js';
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
    throw new Error('secreto interno de la base de datos');
  });
  app.post('/validate', (req, res) => {
    z.object({ quantity: z.number().int().min(1) }).parse(req.body);
    res.json({ ok: true });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return { app, lines };
}

describe('manejo de errores', () => {
  it('convierte un AppError en la respuesta con su código y status', async () => {
    const { app } = buildApp();
    const response = await request(app).get('/boom-app');

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('PRODUCT_UNAVAILABLE');
    expect(response.body.error.details).toEqual({ productId: 'p-1' });
    expect(response.body.error.requestId).toBe(response.headers['x-request-id']);
  });

  it('responde 500 genérico sin exponer el detalle y lo registra con el mismo requestId', async () => {
    const { app, lines } = buildApp();
    const response = await request(app).get('/boom-unknown');

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(response.body)).not.toContain('secreto interno');
    expect(JSON.stringify(response.body)).not.toContain('at ');

    const requestId = response.headers['x-request-id'];
    const errorLog = lines.map((l) => JSON.parse(l)).find((l) => l.level === 50 && l.err);
    expect(errorLog.requestId).toBe(requestId);
    expect(errorLog.err.message).toContain('secreto interno');
    expect(errorLog.err.stack).toBeTruthy();
  });

  it('responde 422 con el detalle por campo en errores de validación (Zod)', async () => {
    const { app } = buildApp();
    const response = await request(app).post('/validate').send({ quantity: 0 });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].field).toBe('quantity');
  });

  it('responde 404 en rutas inexistentes', async () => {
    const { app } = buildApp();
    const response = await request(app).get('/no-existe');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('responde 400 ante un JSON inválido', async () => {
    const { app } = buildApp();
    const response = await request(app)
      .post('/validate')
      .set('Content-Type', 'application/json')
      .send('{ esto no es json');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('reutiliza un X-Request-Id válido y reemplaza uno inseguro', async () => {
    const { app } = buildApp();

    const valid = await request(app).get('/no-existe').set('X-Request-Id', 'req-abc12345');
    expect(valid.headers['x-request-id']).toBe('req-abc12345');

    const unsafe = await request(app).get('/no-existe').set('X-Request-Id', 'no válido <script>');
    expect(unsafe.headers['x-request-id']).not.toBe('no válido <script>');
    expect(unsafe.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});
