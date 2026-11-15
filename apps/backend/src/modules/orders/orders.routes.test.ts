import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../shared/errors/error-handler.js';
import { InMemoryUserPermissionCache } from '../auth/auth.cache.js';
import {
  createAuthenticate,
  createRequirePermission,
} from '../auth/auth.middleware.js';
import type { UserWithPermissions } from '../auth/auth.repository.js';
import type { OrdersService } from './orders.types.js';
import { createOrdersRouter } from './orders.routes.js';

const JWT_SECRET = 'orders-route-test-secret-at-least-32';
const users: Record<string, UserWithPermissions> = {
  admin: {
    id: 'admin',
    email: 'admin@example.test',
    name: 'Admin',
    isActive: true,
    role: { id: 'admin-role', name: 'Admin', systemRole: 'ADMIN' },
    permissions: [],
  },
  cashier: {
    id: 'cashier',
    email: 'cashier@example.test',
    name: 'Cashier',
    isActive: true,
    role: { id: 'cashier-role', name: 'Cashier', systemRole: null },
    permissions: ['orders:view'],
  },
  kitchen: {
    id: 'kitchen',
    email: 'kitchen@example.test',
    name: 'Kitchen',
    isActive: true,
    role: { id: 'kitchen-role', name: 'Kitchen', systemRole: null },
    permissions: ['orders:advance_kitchen'],
  },
};

function createTestApp(service: OrdersService) {
  const authenticate = createAuthenticate({
    jwtSecret: JWT_SECRET,
    repository: {
      findByIdWithPermissions: vi.fn(async (id) => users[id] ?? null),
    },
    cache: new InMemoryUserPermissionCache(60),
  });
  const app = express();
  app.use(
    '/orders',
    createOrdersRouter(service, {
      authenticate,
      requireViewOrders: createRequirePermission()('orders:view'),
    }),
  );
  app.use(errorHandler);
  return app;
}

function bearer(userId: string): string {
  return jwt.sign({ email: `${userId}@example.test` }, JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '15m',
    issuer: 'naticake',
    audience: 'naticake-web',
  });
}

function createService(): OrdersService {
  return {
    listOrders: vi.fn().mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 0,
    }),
    getOrderDetail: vi.fn().mockResolvedValue({ id: 'order-1' }),
  };
}

describe('GET /orders authorization', () => {
  it('requires an authenticated user with orders:view', async () => {
    const service = createService();
    const app = createTestApp(service);

    expect((await request(app).get('/orders')).status).toBe(401);
    const response = await request(app)
      .get('/orders')
      .set('Authorization', `Bearer ${bearer('kitchen')}`);

    expect(response.status).toBe(403);
    expect(service.listOrders).not.toHaveBeenCalled();
  });

  it('allows orders:view and indicates whether financial fields may be returned', async () => {
    const service = createService();
    const app = createTestApp(service);

    const response = await request(app)
      .get('/orders?status=PAID&page=2')
      .set('Authorization', `Bearer ${bearer('cashier')}`);

    expect(response.status).toBe(200);
    expect(service.listOrders).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'PAID', page: '2' }),
      false,
    );
  });

  it('treats Admin as financially privileged despite the empty permission list', async () => {
    const service = createService();
    const app = createTestApp(service);

    const response = await request(app)
      .get('/orders')
      .set('Authorization', `Bearer ${bearer('admin')}`);

    expect(response.status).toBe(200);
    expect(service.listOrders).toHaveBeenCalledWith(expect.anything(), true);
  });

  it('routes order details through the same view permission', async () => {
    const service = createService();
    const app = createTestApp(service);

    const response = await request(app)
      .get('/orders/order-1')
      .set('Authorization', `Bearer ${bearer('cashier')}`);

    expect(response.status).toBe(200);
    expect(service.getOrderDetail).toHaveBeenCalledWith('order-1', false);
  });
});
