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
    const app = createApp({ checkDatabase: async () => undefined, logger, corsOrigins: [] });

    // Act: Perform the HTTP GET request.
    const response = await request(app).get('/health');

    // Assert: Verify HTTP status, payload structure, and middleware execution.
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  /**
   * Error Path: Validates application resilience during an infrastructure outage.
   * Ensures that a database failure does not crash the server, but instead is
   * caught gracefully and returns the appropriate 503 Service Unavailable status.
   */
  it('responds with 503 and status "degraded" when the database fails', async () => {
    // Arrange: Inject a mock database check that throws an error to simulate an outage.
    const app = createApp({
      checkDatabase: async () => {
        throw new Error('Database connection dropped');
      },
      logger,
      corsOrigins: [],
    });

    // Act: Perform the HTTP GET request.
    const response = await request(app).get('/health');

    // Assert: Verify the system degrades gracefully with the correct HTTP status.
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded' });
  });
});

describe('CORS', () => {
  it('allows only the configured origins', async () => {
    const app = createApp({
      checkDatabase: async () => undefined,
      logger,
      corsOrigins: ['http://localhost:5173'],
    });

    const allowed = await request(app).get('/health').set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const denied = await request(app).get('/health').set('Origin', 'http://evil.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});
