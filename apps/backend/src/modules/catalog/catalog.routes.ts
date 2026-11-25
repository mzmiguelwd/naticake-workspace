import type { RequestHandler } from 'express';
import { Router } from 'express';

import { CATALOG_PATHS, PRODUCT_MUTATION_PATH } from './catalog.constants.js';
import type { CatalogController } from './catalog.controller.js';

export interface CatalogRouteGuards {
  authenticate: RequestHandler;
  requireAdmin: RequestHandler;
  /** Who may read the menu: anyone who sells or manages products. */
  requireMenuPermission: RequestHandler;
}

const WRITE_METHODS: ReadonlySet<string> = new Set(['POST', 'PUT']);

/** True for requests that may carry a base64 image, which need a larger body limit. */
export function isProductMutation(method: string, path: string): boolean {
  return WRITE_METHODS.has(method) && PRODUCT_MUTATION_PATH.test(path);
}

export function createCatalogRouter(
  controller: CatalogController,
  guards: CatalogRouteGuards,
): Router {
  const router = Router();
  const { categories, products, menu } = CATALOG_PATHS;
  const readers = [guards.authenticate];
  const admins = [guards.authenticate, guards.requireAdmin];

  router.get(menu, guards.authenticate, guards.requireMenuPermission, controller.getMenu);

  router.get(categories, readers, controller.listCategories);
  router.post(categories, admins, controller.createCategory);
  router.put(`${categories}/:id`, admins, controller.updateCategory);
  router.delete(`${categories}/:id`, admins, controller.deleteCategory);

  router.get(products, readers, controller.listProducts);
  router.post(products, admins, controller.createProduct);
  router.put(`${products}/:id`, admins, controller.updateProduct);
  router.delete(`${products}/:id`, admins, controller.deleteProduct);

  return router;
}
