import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { InMemoryUserPermissionCache } from '../../auth/auth.cache.js';
import { createAuthenticate, createRequirePermission } from '../../auth/auth.middleware.js';
import type { UserWithPermissions } from '../../auth/auth.types.js';
import { createCatalogRouter } from '../catalog.routes.js';

const JWT_SECRET = 'catalog-route-test-secret-at-least-32';
const category = { id: 1, name: 'Tortas', sortOrder: 0 };
const product = {
  id: 'product-1',
  name: 'Torta de zanahoria',
  description: null,
  price: 65000,
  imageUrl: null,
  prepTimeMinutes: 40,
  isActive: true,
  categoryId: 1,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const users: Record<string, UserWithPermissions> = {
  admin: {
    id: 'admin',
    username: 'admin',
    email: 'admin@example.test',
    name: 'Admin',
    isActive: true,
    role: { id: 'admin-role', name: 'Admin', systemRole: 'ADMIN' },
    permissions: [],
  },
  // A role the Admin granted products:manage to.
  catalogManager: {
    id: 'catalogManager',
    username: 'catalog.manager',
    email: 'catalog@example.test',
    name: 'Catalog manager',
    isActive: true,
    role: { id: 'manager-role', name: 'Catalog manager', systemRole: null },
    permissions: ['products:manage'],
  },
  // Default Cashier: sells from the menu, does not manage the catalog.
  cashier: {
    id: 'cashier',
    username: 'cashier',
    email: 'cashier@example.test',
    name: 'Cashier',
    isActive: true,
    role: { id: 'cashier-role', name: 'Cashier', systemRole: null },
    permissions: ['orders:create'],
  },
  // Default Dev: every operational permission, never products:manage (re-synced on each deploy).
  dev: {
    id: 'dev',
    username: 'dev',
    email: 'dev@example.test',
    name: 'Dev',
    isActive: true,
    role: { id: 'dev-role', name: 'Dev', systemRole: 'DEV' },
    permissions: ['orders:create', 'reports:view', 'dev:access'],
  },
};

type Mutation = {
  method: 'post' | 'put' | 'delete';
  path: string;
  body?: Record<string, unknown>;
};

const mutations: Mutation[] = [
  { method: 'post', path: '/categories', body: { name: 'Bebidas', sortOrder: 1 } },
  { method: 'put', path: '/categories/1', body: { name: 'Tortas', sortOrder: 0 } },
  { method: 'delete', path: '/categories/1' },
  {
    method: 'post',
    path: '/products',
    body: { name: 'Torta', price: 100, categoryId: 1 },
  },
  { method: 'put', path: '/products/product-1', body: { isActive: false } },
  { method: 'delete', path: '/products/product-1' },
] as const;

type CatalogController = Parameters<typeof createCatalogRouter>[0];

const mockController: CatalogController = {
  listCategories: vi.fn(async (_req, res) => {
    res.json([category]);
  }),
  createCategory: vi.fn(async (_req, res) => {
    res.status(201).json(category);
  }),
  updateCategory: vi.fn(async (_req, res) => {
    res.json(category);
  }),
  deleteCategory: vi.fn(async (_req, res) => {
    res.status(204).end();
  }),
  listProducts: vi.fn(async (_req, res) => {
    res.json([product]);
  }),
  createProduct: vi.fn(async (_req, res) => {
    res.status(201).json(product);
  }),
  updateProduct: vi.fn(async (_req, res) => {
    res.json(product);
  }),
  deleteProduct: vi.fn(async (_req, res) => {
    res.status(204).end();
  }),
  getMenu: vi.fn(async (_req, res) => {
    res.json([{ ...product, category }]);
  }),
};

function createTestApp() {
  const authenticate = createAuthenticate({
    jwtSecret: JWT_SECRET,
    repository: {
      findUserWithPermissions: vi.fn(async (id) => users[id] ?? null),
    },
    cache: new InMemoryUserPermissionCache(60),
  });

  const requireMenuPermission: express.RequestHandler = (_req, _res, next) => {
    next();
  };

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.use(
    createCatalogRouter(mockController, {
      authenticate,
      requireManage: createRequirePermission()('products:manage'),
      requireMenuPermission,
    }),
  );

  app.use(errorHandler);
  return app;
}

function bearer(userId: string): string {
  const user = users[userId];
  return jwt.sign(
    {
      username: user?.username ?? userId,
      role: user?.role.name ?? 'Cashier',
      systemRole: user?.role.systemRole ?? null,
    },
    JWT_SECRET,
    {
      algorithm: 'HS256',
      subject: userId,
      expiresIn: '15m',
      issuer: 'naticake',
      audience: 'naticake-web',
    },
  );
}

async function sendMutation(app: express.Express, mutation: Mutation, token?: string) {
  let test =
    mutation.method === 'post'
      ? request(app).post(mutation.path)
      : mutation.method === 'put'
        ? request(app).put(mutation.path)
        : request(app).delete(mutation.path);
  if ('body' in mutation) test = test.send(mutation.body);
  if (token) test = test.set('Authorization', `Bearer ${token}`);
  return test;
}

describe('catalog route authorization', () => {
  let app: express.Express;

  beforeEach(() => {
    vi.clearAllMocks();
    app = createTestApp();
  });

  it('requires an authenticated active user to read catalog data', async () => {
    expect((await request(app).get('/categories')).status).toBe(401);
    expect((await request(app).get('/products')).status).toBe(401);
    expect((await request(app).get('/menu')).status).toBe(401);
  });

  it('keeps the full catalog and its changes from roles without products:manage', async () => {
    for (const userId of ['cashier', 'dev']) {
      const token = bearer(userId);
      const auth = `Bearer ${token}`;
      expect((await request(app).get('/categories').set('Authorization', auth)).status).toBe(403);
      expect((await request(app).get('/products').set('Authorization', auth)).status).toBe(403);

      for (const mutation of mutations) {
        const response = await sendMutation(app, mutation, token);
        expect(response.status, `${userId} ${mutation.method} ${mutation.path}`).toBe(403);
      }
    }

    expect(mockController.listCategories).not.toHaveBeenCalled();
    expect(mockController.listProducts).not.toHaveBeenCalled();
    expect(mockController.createCategory).not.toHaveBeenCalled();
    expect(mockController.updateCategory).not.toHaveBeenCalled();
    expect(mockController.deleteCategory).not.toHaveBeenCalled();
    expect(mockController.createProduct).not.toHaveBeenCalled();
    expect(mockController.updateProduct).not.toHaveBeenCalled();
    expect(mockController.deleteProduct).not.toHaveBeenCalled();
  });

  it('lets a role granted products:manage read and change the catalog', async () => {
    const token = bearer('catalogManager');
    expect(
      (await request(app).get('/products').set('Authorization', `Bearer ${token}`)).status,
    ).toBe(200);
    for (const mutation of mutations) {
      const response = await sendMutation(app, mutation, token);
      expect(response.status, `${mutation.method.toUpperCase()} ${mutation.path}`).toBe(
        mutation.method === 'post' ? 201 : mutation.method === 'delete' ? 204 : 200,
      );
    }
  });

  it('allows the Admin to use every category and product mutation', async () => {
    const token = bearer('admin');
    for (const mutation of mutations) {
      const response = await sendMutation(app, mutation, token);
      expect(response.status, `${mutation.method.toUpperCase()} ${mutation.path}`).toBe(
        mutation.method === 'post' ? 201 : mutation.method === 'delete' ? 204 : 200,
      );
    }
    expect(mockController.createCategory).toHaveBeenCalledOnce();
    expect(mockController.updateCategory).toHaveBeenCalledOnce();
    expect(mockController.deleteCategory).toHaveBeenCalledOnce();
    expect(mockController.createProduct).toHaveBeenCalledOnce();
    expect(mockController.updateProduct).toHaveBeenCalledOnce();
    expect(mockController.deleteProduct).toHaveBeenCalledOnce();
  });
});
