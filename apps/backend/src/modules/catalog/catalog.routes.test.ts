import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../shared/errors/error-handler.js';
import { InMemoryUserPermissionCache } from '../auth/auth.cache.js';
import {
  createAuthenticate,
  createRequireAdmin,
  createRequirePermission,
} from '../auth/auth.middleware.js';
import type { UserWithPermissions } from '../auth/auth.repository.js';
import type { CatalogService } from './catalog.service.js';
import { createCatalogRouter } from './catalog.routes.js';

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
    permissions: ['orders:create'],
  },
  catalogManager: {
    id: 'catalog-manager',
    email: 'catalog-manager@example.test',
    name: 'Catalog Manager',
    isActive: true,
    role: { id: 'catalog-role', name: 'Catalog Manager', systemRole: null },
    permissions: ['products:manage'],
  },
  kitchen: {
    id: 'kitchen',
    email: 'kitchen@example.test',
    name: 'Kitchen',
    isActive: true,
    role: { id: 'kitchen-role', name: 'Kitchen', systemRole: null },
    permissions: ['orders:view', 'orders:advance_kitchen'],
  },
  dev: {
    id: 'dev',
    email: 'dev@example.test',
    name: 'Dev',
    isActive: true,
    role: { id: 'dev-role', name: 'Dev', systemRole: 'DEV' },
    permissions: ['products:manage'],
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

function createService(): CatalogService {
  return {
    listCategories: vi.fn().mockResolvedValue([category]),
    createCategory: vi.fn().mockResolvedValue(category),
    updateCategory: vi.fn().mockResolvedValue(category),
    deleteCategory: vi.fn().mockResolvedValue(undefined),
    listProducts: vi.fn().mockResolvedValue([product]),
    createProduct: vi.fn().mockResolvedValue(product),
    updateProduct: vi.fn().mockResolvedValue(product),
    deleteProduct: vi.fn().mockResolvedValue(undefined),
    getMenu: vi.fn().mockResolvedValue([{ ...product, category }]),
  };
}

function createTestApp(service: CatalogService) {
  const authenticate = createAuthenticate({
    jwtSecret: JWT_SECRET,
    repository: {
      findByIdWithPermissions: vi.fn(async (id) => users[id] ?? null),
    },
    cache: new InMemoryUserPermissionCache(60),
  });
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use(
    createCatalogRouter(service, {
      authenticate,
      requireAdmin: createRequireAdmin(),
      requireMenuPermission: createRequirePermission()(['orders:create', 'products:manage']),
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
  let service: CatalogService;
  let app: express.Express;

  beforeEach(() => {
    service = createService();
    app = createTestApp(service);
  });

  it('requires an authenticated active user to read catalog data', async () => {
    expect((await request(app).get('/categories')).status).toBe(401);
    expect((await request(app).get('/products')).status).toBe(401);
    expect((await request(app).get('/menu')).status).toBe(401);
  });

  it('allows the menu to users with either required permission', async () => {
    for (const userId of ['cashier', 'catalogManager']) {
      const response = await request(app)
        .get('/menu')
        .set('Authorization', `Bearer ${bearer(userId)}`);

      expect(response.status, userId).toBe(200);
      expect(service.getMenu).toHaveBeenCalled();
    }
  });

  it('returns menu products with category and menu fields', async () => {
    const response = await request(app)
      .get('/menu')
      .set('Authorization', `Bearer ${bearer('cashier')}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject([
      {
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.price,
        imageUrl: product.imageUrl,
        prepTimeMinutes: product.prepTimeMinutes,
        category: { id: category.id, name: category.name },
      },
    ]);
  });

  it('returns an empty menu with status 200', async () => {
    vi.mocked(service.getMenu).mockResolvedValue([]);

    const response = await request(app)
      .get('/menu')
      .set('Authorization', `Bearer ${bearer('cashier')}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('rejects users without either menu permission', async () => {
    const response = await request(app)
      .get('/menu')
      .set('Authorization', `Bearer ${bearer('kitchen')}`);

    expect(response.status).toBe(403);
    expect(service.getMenu).not.toHaveBeenCalled();
  });

  it('allows authenticated non-admins to list categories and products only', async () => {
    const token = bearer('cashier');
    expect(
      (await request(app).get('/categories').set('Authorization', `Bearer ${token}`)).status,
    ).toBe(200);
    expect(
      (await request(app).get('/products').set('Authorization', `Bearer ${token}`)).status,
    ).toBe(200);

    for (const mutation of mutations) {
      const response = await sendMutation(app, mutation, token);
      expect(response.status, `${mutation.method.toUpperCase()} ${mutation.path}`).toBe(403);
    }

    expect(service.createCategory).not.toHaveBeenCalled();
    expect(service.updateCategory).not.toHaveBeenCalled();
    expect(service.deleteCategory).not.toHaveBeenCalled();
    expect(service.createProduct).not.toHaveBeenCalled();
    expect(service.updateProduct).not.toHaveBeenCalled();
    expect(service.deleteProduct).not.toHaveBeenCalled();
  });

  it('does not let a non-admin with products:manage write to the catalog', async () => {
    const token = bearer('dev');
    for (const mutation of mutations) {
      const response = await sendMutation(app, mutation, token);
      expect(response.status, `${mutation.method.toUpperCase()} ${mutation.path}`).toBe(403);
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
    expect(service.createCategory).toHaveBeenCalledOnce();
    expect(service.updateCategory).toHaveBeenCalledOnce();
    expect(service.deleteCategory).toHaveBeenCalledOnce();
    expect(service.createProduct).toHaveBeenCalledOnce();
    expect(service.updateProduct).toHaveBeenCalledOnce();
    expect(service.deleteProduct).toHaveBeenCalledOnce();
  });

  it('protects legacy catalog write routes with the same Admin-only rule', async () => {
    const token = bearer('cashier');
    for (const mutation of [
      { method: 'post', path: '/catalog/categories', body: { name: 'Bebidas' } },
      { method: 'put', path: '/catalog/categories/1', body: { name: 'Postres' } },
      { method: 'delete', path: '/catalog/categories/1' },
      {
        method: 'post',
        path: '/catalog/products',
        body: { name: 'Torta', price: 10, categoryId: 1 },
      },
      { method: 'put', path: '/catalog/products/product-1', body: { isActive: false } },
      { method: 'delete', path: '/catalog/products/product-1' },
    ] satisfies Mutation[]) {
      const response = await sendMutation(app, mutation, token);
      expect(response.status, `${mutation.method.toUpperCase()} ${mutation.path}`).toBe(403);
    }
  });

  it('rejects malformed category ids before calling category mutations', async () => {
    const token = bearer('admin');
    const update = await request(app)
      .put('/categories/not-a-number')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Postres' });
    const remove = await request(app)
      .delete('/categories/0')
      .set('Authorization', `Bearer ${token}`);

    expect(update.status).toBe(422);
    expect(remove.status).toBe(422);
    expect(service.updateCategory).not.toHaveBeenCalled();
    expect(service.deleteCategory).not.toHaveBeenCalled();
  });
});
