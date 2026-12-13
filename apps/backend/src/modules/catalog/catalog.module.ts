import express, { Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import { UPLOADS_MAX_AGE, UPLOADS_ROUTE } from './catalog.constants.js';
import { createCatalogController } from './catalog.controller.js';
import { createCatalogRouter } from './catalog.routes.js';
import { createProductService } from './catalog.service.js';
import { type ImageStorage, unconfiguredImageStorage } from './catalog.storage.js';

/** Anyone who sells or manages products may read the current menu. */
const MENU_PERMISSIONS = [PERMISSIONS.ordersCreate, PERMISSIONS.productsManage];

export interface CatalogModuleOptions {
  /** Where product images are saved. Without it uploads fail (tests). */
  imageStorage?: ImageStorage;
  /** Directory served at /uploads (local driver). Without it nothing is served. */
  localImageDirectory?: string;
}

export function createCatalogModule({
  imageStorage = unconfiguredImageStorage,
  localImageDirectory,
}: CatalogModuleOptions = {}): Router {
  const router = Router();

  if (localImageDirectory) {
    router.use(
      UPLOADS_ROUTE,
      express.static(localImageDirectory, {
        dotfiles: 'deny',
        immutable: true,
        index: false,
        maxAge: UPLOADS_MAX_AGE,
      }),
    );
  }

  router.use(
    createCatalogRouter(createCatalogController(createProductService(imageStorage)), {
      authenticate,
      requireManage: requirePermission(PERMISSIONS.productsManage),
      requireMenuPermission: requirePermission(MENU_PERMISSIONS),
    }),
  );

  return router;
}
