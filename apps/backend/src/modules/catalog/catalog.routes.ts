import type { RequestHandler } from 'express';
import { Router } from 'express';

import { CATALOG_PATHS, PRODUCT_MUTATION_PATH } from './catalog.constants.js';
import type { CatalogController } from './catalog.controller.js';

export interface CatalogRouteGuards {
  authenticate: RequestHandler;
  /** Who may read the full catalog and change it: products:manage (Admin bypasses it). */
  requireManage: RequestHandler;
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
  // The full catalog (inactive products included) is the Catálogo screen's: same permission to
  // read and to change it. Selling only needs the active menu.
  const managers = [guards.authenticate, guards.requireManage];

  router.get(menu, guards.authenticate, guards.requireMenuPermission, controller.getMenu);

  router.get(categories, managers, controller.listCategories);
  router.post(categories, managers, controller.createCategory);
  router.put(`${categories}/:id`, managers, controller.updateCategory);
  router.delete(`${categories}/:id`, managers, controller.deleteCategory);

  router.get(products, managers, controller.listProducts);
  router.post(products, managers, controller.createProduct);
  router.put(`${products}/:id`, managers, controller.updateProduct);
  router.delete(`${products}/:id`, managers, controller.deleteProduct);

  return router;
}
