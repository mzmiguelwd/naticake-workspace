import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { createLogger } from './shared/logger/logger.js';

const logger = createLogger({ level: 'silent' });

describe('GET /health', () => {
  it('responde 200 con status "ok" cuando la base de datos responde', async () => {
    const app = createApp({ checkDatabase: async () => undefined, logger });
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  it('responde 503 con status "degraded" cuando la base de datos falla', async () => {
    const app = createApp({
      checkDatabase: async () => {
        throw new Error('base de datos caída');
      },
      logger,
    });
    const response = await request(app).get('/health');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded' });
  });
});
