/**
 * @fileoverview Integration test suite for the Express application factory.
 * Utilizes Supertest to perform HTTP-level testing without binding to a network port.
 * Highlights the effectiveness of dependency injection by mocking the database
 * connection to validate both healthy and degraded application states safely.
 * @module app.test
 */

import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from './app.js';
import { createLogger } from './shared/logger/create-logger.js';

/**
 * Initialize a silent logger instance for the test environment.
 * This prevents expected error logs (like DB connection failures) from
 * cluttering the console output during test execution.
 */
const logger = createLogger({ level: 'silent' });

describe('GET /health', () => {
  /**
   * Happy Path: Validates that the application boots correctly and the database is reachable.
   * Also implicitly tests the requestContext middleware by asserting the presence
   * of the 'x-request-id' header in the response.
   */
  it('responds with 200 and status "ok" when the database is responsive', async () => {
    // Arrange: Inject a mock database check that resolves successfully immediately.
    const app = createApp({ checkDatabase: async () => undefined, logger, version: 'test' });

    // Act: Perform the HTTP GET request.
    const response = await request(app).get('/health');

    // Assert: Verify HTTP status, payload structure, and middleware execution.
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', version: 'test' });
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  /**
   * Error Path: Validates application resilience during an infrastructure outage.
   * Ensures that a database failure does not crash the server, but instead is
   * caught gracefully and returns the appropriate 503 Service Unavailable status.
   * The deploy workflow relies on this: it treats a non-2xx /health as "not live yet".
   * The body must never include the error message.
   */
  it('responds with 503 and status "degraded" when the database fails', async () => {
    // Arrange: Inject a mock database check that throws an error to simulate an outage.
    const app = createApp({
      checkDatabase: async () => {
        throw new Error('Database connection dropped');
      },
      logger,
      version: 'test',
    });

    // Act: Perform the HTTP GET request.
    const response = await request(app).get('/health');

    // Assert: Verify the system degrades gracefully with the correct HTTP status.
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded', version: 'test' });
  });
});

describe('unknown routes', () => {
  it('responds with 404 for a route that does not exist', async () => {
    const app = createApp({ checkDatabase: async () => undefined, logger, version: 'test' });
    const response = await request(app).get('/does-not-exist');
    expect(response.status).toBe(404);
  });
});

describe('response headers', () => {
  it('does not expose the Express version through x-powered-by', async () => {
    const app = createApp({ checkDatabase: async () => undefined, logger, version: 'test' });
    const response = await request(app).get('/health');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

describe('cross-origin requests', () => {
  it('does not send CORS headers', async () => {
    const app = createApp({ checkDatabase: async () => undefined, logger, version: 'test' });
    const response = await request(app).get('/health').set('Origin', 'http://evil.example');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not answer a preflight request with CORS headers', async () => {
    const app = createApp({ checkDatabase: async () => undefined, logger, version: 'test' });
    const response = await request(app)
      .options('/health')
      .set('Origin', 'http://evil.example')
      .set('Access-Control-Request-Method', 'GET');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    expect(response.headers['access-control-allow-methods']).toBeUndefined();
  });
});

describe('HT-03 application regressions', () => {
  it('returns correlated JSON errors for malformed and oversized bodies', async () => {
    const app = createApp({ checkDatabase: async () => {}, logger, version: 'test' });
    const oversized = await request(app)
      .post('/unknown')
      .send({ value: 'x'.repeat(1024 * 1024) });
    expect(oversized.status).toBe(413);
    expect(oversized.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    expect(oversized.body.error.requestId).toBe(oversized.headers['x-request-id']);
    const invalid = await request(app)
      .post('/unknown')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('INVALID_JSON');
    expect(invalid.body.error.requestId).toBe(invalid.headers['x-request-id']);
  });
  it('preserves health availability contract and sanitizes correlated technical logs', async () => {
    const lines: string[] = [];
    const healthLogger = createLogger({
      level: 'debug',
      destination: {
        write: (line: string) => {
          lines.push(line);
        },
      },
    });
    const app = createApp({
      checkDatabase: async () => {
        throw new Error('database phone 573001234567');
      },
      logger: healthLogger,
      version: 'commit-test',
    });
    const response = await request(app).get('/health');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded', version: 'commit-test' });
    const records = lines.map((line) => JSON.parse(line));
    expect(records).toHaveLength(2);
    for (const record of records) expect(record.requestId).toBe(response.headers['x-request-id']);
    expect(records[0].err.stack).toBeTruthy();
    expect(lines.join('')).not.toContain('573001234567');
  });
});
