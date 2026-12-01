import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { createApp } from '../../../app.js';
import { createLogger } from '../../../shared/logger/create-logger.js';
import { InMemoryUserPermissionCache } from '../../auth/auth.cache.js';
import { createAuthenticate } from '../../auth/auth.middleware.js';
import { createTokenIssuer } from '../../auth/auth.tokens.js';
import type { TestPhone, TestPhonesRepository } from '../test-phones.types.js';

const phone = '12345678';
function setup(role: 'ADMIN' | 'DEV' | null = 'DEV', permissions = ['dev:access']) {
  const items = new Map<string, TestPhone>();
  const repository: TestPhonesRepository = {
    list: vi.fn(async () => [...items.values()]),
    create: vi.fn(async (number: string, label: string | null) => {
      if (items.has(number)) return { status: 'already_registered' as const };
      const item = { phone: number, label, createdAt: new Date() };
      items.set(number, item);
      return { status: 'created' as const, testPhone: item };
    }),
    updateLabel: vi.fn(async (number, label) => {
      const item = items.get(number);
      if (!item) return null;
      const updated = { ...item, label };
      items.set(number, updated);
      return updated;
    }),
    remove: vi.fn(async (number) => items.delete(number)),
  };
  const user = {
    id: 'user',
    username: 'dev',
    email: 'dev@example.com',
    name: 'Dev',
    isActive: true,
    role: { id: 'role', name: 'Role', systemRole: role },
    permissions,
  };
  const secret = 'test-only-secret-with-at-least-32-characters';
  const authentication = createAuthenticate({
    jwtSecret: secret,
    cache: new InMemoryUserPermissionCache(),
    repository: { findUserWithPermissions: async () => user },
  });
  const token = createTokenIssuer(secret).createSession(user).accessToken;
  const lines: string[] = [];
  const app = createApp({
    checkDatabase: async () => {},
    version: 'test',
    logger: createLogger({
      level: 'info',
      destination: {
        write: (line: string) => {
          lines.push(line);
        },
      },
    }),
    testPhones: { repository, authentication },
  });
  return { app, repository, token, items, lines };
}

describe('test-phones routes', () => {
  it('normalizes, lists, updates and retires registry entries', async () => {
    const { app, token, repository } = setup();
    const created = await request(app)
      .post('/test-phones')
      .auth(token, { type: 'bearer' })
      .send({ phone: '+12 345 678', label: ' Test ' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ phone, label: 'Test' });
    expect(
      (await request(app).get('/test-phones').auth(token, { type: 'bearer' })).body.items,
    ).toHaveLength(1);
    const updated = await request(app)
      .patch(`/test-phones/${phone}`)
      .auth(token, { type: 'bearer' })
      .send({ label: null });
    expect(updated.status).toBe(200);
    expect(updated.body.label).toBeNull();
    expect(
      (await request(app).delete(`/test-phones/${phone}`).auth(token, { type: 'bearer' })).status,
    ).toBe(204);
    expect(repository.remove).toHaveBeenCalledWith(phone);
  });

  it.each(['get', 'post', 'patch', 'delete'] as const)(
    '%s rejects anonymous and unauthorized users',
    async (method) => {
      const { app, token, repository } = setup('DEV', []);
      const path = method === 'get' || method === 'post' ? '/test-phones' : `/test-phones/${phone}`;
      expect((await request(app)[method](path)).status).toBe(401);
      expect((await request(app)[method](path).auth(token, { type: 'bearer' })).status).toBe(403);
      expect(repository.list).not.toHaveBeenCalled();
      expect(repository.create).not.toHaveBeenCalled();
    },
  );

  it('allows ADMIN without assigned permissions', async () => {
    const { app, token } = setup('ADMIN', []);
    expect((await request(app).get('/test-phones').auth(token, { type: 'bearer' })).status).toBe(
      200,
    );
  });

  it('rejects real identities and fails closed on creation errors', async () => {
    const { app, token, repository } = setup();
    vi.mocked(repository.create)
      .mockResolvedValueOnce({ status: 'real_customer' })
      .mockRejectedValueOnce(new Error('unavailable'));

    const send = () =>
      request(app).post('/test-phones').auth(token, { type: 'bearer' }).send({ phone });

    const conflict = await send();
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('PHONE_IN_USE_BY_REAL_CUSTOMER');

    const failure = await send();
    expect(failure.status).toBe(500);
    expect(failure.body.error.message).toBe('Error interno del servidor');
  });

  it('allows historical test identities and handles duplicate races', async () => {
    const { app, token } = setup();
    const results = await Promise.all(
      [phone, '+12 345 678'].map((number) =>
        request(app).post('/test-phones').auth(token, { type: 'bearer' }).send({ phone: number }),
      ),
    );
    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    expect(results.find((result) => result.status === 409)?.body.error.code).toBe(
      'TEST_PHONE_ALREADY_EXISTS',
    );
  });

  it.each([
    { phone: 'abc123' },
    { phone: '123' },
    { phone: '01234567' },
    { phone, isTest: false },
    { phone, label: 'x'.repeat(101) },
  ])('validates POST %j', async (body) => {
    const { app, token } = setup();
    expect(
      (await request(app).post('/test-phones').auth(token, { type: 'bearer' }).send(body)).status,
    ).toBe(422);
  });

  it('rejects phone mutation and returns 404 for absent records', async () => {
    const { app, token } = setup();
    for (const body of [{}, { phone }, { label: null, phone }])
      expect(
        (
          await request(app)
            .patch(`/test-phones/${phone}`)
            .auth(token, { type: 'bearer' })
            .send(body)
        ).status,
      ).toBe(422);
    expect(
      (
        await request(app)
          .patch(`/test-phones/${phone}`)
          .auth(token, { type: 'bearer' })
          .send({ label: 'x' })
      ).status,
    ).toBe(404);
    expect(
      (await request(app).delete(`/test-phones/${phone}`).auth(token, { type: 'bearer' })).status,
    ).toBe(404);
  });

  it('never logs URL phones, labels or query strings', async () => {
    const { app, token, lines } = setup();
    await request(app)
      .post('/test-phones')
      .auth(token, { type: 'bearer' })
      .send({ phone, label: 'Private label' });
    for (const path of [phone, '%2B12%20345%20678', 'invalid-private-label'])
      await request(app)
        .delete(`/test-phones/${path}?secret=private`)
        .auth(token, { type: 'bearer' });
    const logs = lines.join('');
    for (const value of [phone, 'Private label', 'invalid-private-label', 'secret='])
      expect(logs).not.toContain(value);
  });

  it('returns a field-level validation error for an invalid phone param', async () => {
    const { app, token } = setup();

    const response = await request(app)
      .patch('/test-phones/invalid-phone')
      .auth(token, { type: 'bearer' })
      .send({ label: 'Test' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual([expect.objectContaining({ field: 'phone' })]);
  });
});
