import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app.js';
import { createLogger } from '../../shared/logger/create-logger.js';
import { createAuthenticate } from '../auth/auth.middleware.js';
import { InMemoryUserPermissionCache } from '../auth/auth.cache.js';
import { createTokenIssuer } from '../auth/auth.tokens.js';
import type { OrdersRepository } from './orders.types.js';
const id = '56a83972-ecc9-4689-926a-fb2615375dc3';
function setup(
  role: 'ADMIN' | 'DEV' | null = null,
  permissions = ['orders:cancel'],
  active = true,
) {
  const user = {
    id: 'actor',
    name: 'Actor',
    email: 'actor@example.com',
    isActive: active,
    role: { id: 'role', name: 'Role', systemRole: role },
    permissions,
  };
  const secret = 'test-only-secret-with-at-least-32-characters';
  const authentication = createAuthenticate({
    jwtSecret: secret,
    cache: new InMemoryUserPermissionCache(),
    repository: { findByIdWithPermissions: async () => user },
  });
  const repository: OrdersRepository = {
    cancellationContext: vi.fn(async () => ({
      id,
      orderNumber: 12,
      status: 'PAID' as const,
      requiresRefundConfirmation: true,
    })),
    transaction: async (work) =>
      work({
        findOrder: async () => ({ id, orderNumber: 12, status: 'PAID' }),
        hasConfirmedPayments: async () => true,
        applyTransition: async () => true,
        refundConfirmedPayments: async () => {},
        recordTransition: async () => {},
      }),
  };
  const app = createApp({
    checkDatabase: async () => {},
    version: 'test',
    logger: createLogger({ level: 'silent' }),
    orders: { repository, authentication },
  });
  const token = createTokenIssuer(secret).createSession(user).accessToken;
  return { app, token, repository };
}
describe('HU-12 HTTP', () => {
  it('rejects anonymous callers', async () => {
    const { app } = setup();
    expect((await request(app).get('/orders/cancellation-context?orderNumber=12')).status).toBe(
      401,
    );
    expect(
      (await request(app).post(`/orders/${id}/cancel`).send({ reason: 'Motivo válido' })).status,
    ).toBe(401);
  });
  it.each([
    [null, [], true, 403],
    ['DEV', ['sandbox:access'], true, 403],
    ['ADMIN', [], true, 200],
    [null, ['orders:cancel'], false, 401],
  ] as const)('checks role %s and active status', async (role, permissions, active, expected) => {
    const { app, token } = setup(role, [...permissions], active);
    expect(
      (
        await request(app)
          .get('/orders/cancellation-context?orderNumber=12')
          .auth(token, { type: 'bearer' })
      ).status,
    ).toBe(expected);
  });
  it.each(['ADMIN', 'DEV', null] as const)('ignores X-Sandbox for %s', async (role) => {
    const { app, token, repository } = setup(role);
    const response = await request(app)
      .get('/orders/cancellation-context?orderNumber=12')
      .set('X-Sandbox', 'true')
      .auth(token, { type: 'bearer' });
    expect(response.status).toBe(200);
    expect(repository.cancellationContext).toHaveBeenCalledWith(12, {
      userId: 'actor',
      isTest: role === 'DEV',
    });
    expect(Object.keys(response.body).sort()).toEqual([
      'id',
      'orderNumber',
      'requiresRefundConfirmation',
      'status',
    ]);
  });
  it('uses public validation/refund/success contracts', async () => {
    const { app, token } = setup();
    const send = (body: object) =>
      request(app).post(`/orders/${id}/cancel`).auth(token, { type: 'bearer' }).send(body);
    const invalid = await send({ reason: 'abc' });
    expect(invalid.status).toBe(422);
    expect(invalid.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      requestId: expect.any(String),
    });
    expect((await send({ reason: 'Motivo válido' })).body.error.code).toBe('REFUND_REQUIRED');
    const result = await send({ reason: 'Motivo válido', refundConfirmed: true });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ id, status: 'CANCELLED', cancelledAt: expect.any(String) });
    expect(result.body.payments).toBeUndefined();
  });
  it('returns 404 or generic 500 without sensitive information', async () => {
    const { app, token, repository } = setup();
    vi.mocked(repository.cancellationContext)
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error('private database details'));
    const lookup = () =>
      request(app)
        .get('/orders/cancellation-context?orderNumber=12')
        .auth(token, { type: 'bearer' });
    expect((await lookup()).status).toBe(404);
    const failure = await lookup();
    expect(failure.status).toBe(500);
    expect(JSON.stringify(failure.body)).not.toContain('private');
  });
});
