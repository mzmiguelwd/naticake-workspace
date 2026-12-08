import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { KdsStreamHub } from '../kds.hub.js';
import { createKdsRouter } from '../kds.routes.js';
import { KdsService } from '../kds.service.js';
import type { KdsQueueItem } from '../kds.types.js';

const mockUser = vi.hoisted(() => ({
  current: {
    id: 'kitchen-1',
    email: 'kitchen@naticake.com',
    name: 'Cocina',
    isActive: true,
    role: { id: 'role-k', name: 'Kitchen', systemRole: null },
    permissions: new Set<string>(['orders:view']),
  },
}));

vi.mock('../../auth/auth.middleware.js', async () => {
  const { requestContextStore } = await import('../../../shared/context/index.js');
  const { httpErrors } = await import('../../../shared/errors/app-error.js');

  return {
    authenticate: (req: express.Request, _res: express.Response, next: express.NextFunction) => {
      req.user = mockUser.current as never;
      requestContextStore.run(
        {
          userId: mockUser.current.id,
          systemRole: mockUser.current.role.systemRole,
          isTest: mockUser.current.role.systemRole === 'DEV',
          requestId: 'test-req',
          actor: 'user',
        },
        () => next(),
      );
    },
    requirePermission: (perm: string) => {
      return (req: express.Request, _res: express.Response, next: express.NextFunction) => {
        const user = req.user as typeof mockUser.current | undefined;
        if (!user?.permissions.has(perm)) {
          next(httpErrors.forbidden());
          return;
        }
        next();
      };
    },
  };
});

vi.mock('../../auth/auth.permissions.js', () => ({
  hasPermission: (user: typeof mockUser.current, permission: string) =>
    user.permissions.has(permission),
}));

function buildTestApp(queueItems: KdsQueueItem[] = []) {
  const hub = new KdsStreamHub();
  const service = new KdsService({
    repository: {
      findActiveQueue: vi.fn().mockResolvedValue(queueItems),
      findQueueItemById: vi.fn().mockResolvedValue(queueItems[0] ?? null),
    },
    hub,
  });

  const app = express();
  app.use('/kds', createKdsRouter(service, hub));
  app.use(errorHandler);

  return { app, hub };
}

describe('KDS routes', () => {
  it('returns active queue without financial fields or customer phones', async () => {
    mockUser.current.permissions = new Set(['orders:view']);
    const { app } = buildTestApp([
      {
        id: 'o-1',
        orderNumber: 42,
        isTest: false,
        status: 'PENDING',
        source: 'POS',
        deliveryMethod: 'DELIVERY',
        scheduledFor: '2026-11-27T19:00:00.000Z',
        readyNotifiedAt: null,
        preparationStartedAt: null,
        maxPrepTimeMinutes: 40,
        items: [{ id: 'i-1', productId: 'p-1', name: 'Brownie', quantity: 2 }],
        customerName: 'John Doe',
        deliveryNotes: 'Leave at the door',
        eventName: 'Birthday Party',
      },
    ]);

    const res = await request(app).get('/kds/queue').expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).not.toHaveProperty('total');
    expect(res.body.data[0]).not.toHaveProperty('payments');
    expect(res.body.data[0]).not.toHaveProperty('customerPhone');
  });

  it('returns 403 on GET /kds/queue without orders:view', async () => {
    mockUser.current.permissions = new Set([]);
    const { app } = buildTestApp();

    await request(app).get('/kds/queue').expect(403);
  });

  it('issues a stream ticket with POST /kds/stream-ticket', async () => {
    mockUser.current.permissions = new Set(['orders:view']);
    const { app } = buildTestApp();

    const res = await request(app).post('/kds/stream-ticket').expect(201);

    expect(typeof res.body.ticket).toBe('string');
    expect(res.body.expiresInSeconds).toBe(30);
  });

  it('rejects GET /kds/stream with missing or invalid ticket with 401', async () => {
    const { app } = buildTestApp();

    await request(app).get('/kds/stream').expect(401);
    await request(app).get('/kds/stream?ticket=invalid').expect(401);
  });
});
