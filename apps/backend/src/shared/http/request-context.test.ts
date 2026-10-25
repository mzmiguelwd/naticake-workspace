import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createLogger } from '../logger/create-logger.js';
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
