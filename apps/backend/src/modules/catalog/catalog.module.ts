import express, { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requireAdmin, requirePermission } from '../auth/index.js';
import { UPLOADS_MAX_AGE, UPLOADS_ROUTE } from './catalog.constants.js';
import { createCatalogController } from './catalog.controller.js';
import { createCatalogRouter } from './catalog.routes.js';
import { getLocalImageDirectory } from './catalog.storage.js';

/** Anyone who sells or manages products may read the current menu (RF-HU07-1). */
const MENU_PERMISSIONS = [PERMISSIONS.ordersCreate, PERMISSIONS.productsManage];

export interface CatalogModuleOptions {
  /** Override the local image directory for tests and nonstandard deployments. */
  localImageDirectory?: string;
}

export function createCatalogModule({ localImageDirectory }: CatalogModuleOptions = {}): Router {
  const router = Router();

  router.use(
    UPLOADS_ROUTE,
    express.static(localImageDirectory ?? getLocalImageDirectory(), {
      dotfiles: 'deny',
      immutable: true,
      index: false,
      maxAge: UPLOADS_MAX_AGE,
    }),
  );

  router.use(
    createCatalogRouter(createCatalogController(), {
      authenticate,
      requireAdmin,
      requireMenuPermission: requirePermission(MENU_PERMISSIONS),
    }),
  );

  return router;
}
