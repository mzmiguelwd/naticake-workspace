import { Router } from 'express';
import type { RequestHandler } from 'express';

import { authenticate, requireAdmin, requirePermission } from '../auth/auth.middleware.js';
import type { CatalogService } from './catalog.service.js';
import { createCatalogController } from './catalog.controller.js';

export interface CatalogRouteGuards {
  authenticate?: RequestHandler;
  requireAdmin?: RequestHandler;
  requireMenuPermission?: RequestHandler;
}

export function createCatalogRouter(
  service: CatalogService,
  guards: CatalogRouteGuards = {},
): Router {
  const router = Router();
  const controller = createCatalogController(service);
  const authenticateHandler = guards.authenticate ?? authenticate;
  const requireAdminHandler = guards.requireAdmin ?? requireAdmin;
  const requireMenuPermissionHandler =
    guards.requireMenuPermission ?? requirePermission(['orders:create', 'products:manage']);

  router.get('/menu', authenticateHandler, requireMenuPermissionHandler, controller.getMenu);
  router.get(
    '/catalog/menu',
    authenticateHandler,
    requireMenuPermissionHandler,
    controller.getMenu,
  );

  router.get('/categories', authenticateHandler, controller.listCategories);
  router.post('/categories', authenticateHandler, requireAdminHandler, controller.createCategory);
  router.put(
    '/categories/:id',
    authenticateHandler,
    requireAdminHandler,
    controller.updateCategory,
  );
  router.delete(
    '/categories/:id',
    authenticateHandler,
    requireAdminHandler,
    controller.deleteCategory,
  );

  router.get('/products', authenticateHandler, controller.listProducts);
  router.post('/products', authenticateHandler, requireAdminHandler, controller.createProduct);
  router.put('/products/:id', authenticateHandler, requireAdminHandler, controller.updateProduct);
  router.delete(
    '/products/:id',
    authenticateHandler,
    requireAdminHandler,
    controller.deleteProduct,
  );

  router.get('/catalog/categories', authenticateHandler, controller.listCategories);
  router.post(
    '/catalog/categories',
    authenticateHandler,
    requireAdminHandler,
    controller.createCategory,
  );
  router.put(
    '/catalog/categories/:id',
    authenticateHandler,
    requireAdminHandler,
    controller.updateCategory,
  );
  router.delete(
    '/catalog/categories/:id',
    authenticateHandler,
    requireAdminHandler,
    controller.deleteCategory,
  );

  router.get('/catalog/products', authenticateHandler, controller.listProducts);
  router.post(
    '/catalog/products',
    authenticateHandler,
    requireAdminHandler,
    controller.createProduct,
  );
  router.put(
    '/catalog/products/:id',
    authenticateHandler,
    requireAdminHandler,
    controller.updateProduct,
  );
  router.delete(
    '/catalog/products/:id',
    authenticateHandler,
    requireAdminHandler,
    controller.deleteProduct,
  );

  return router;
}
