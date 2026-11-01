import type { Router } from 'express';

import { createCatalogRouter } from './catalog.routes.js';
import { createCatalogService, catalogRepository } from './catalog.service.js';

export function createCatalogModule(): Router {
  return createCatalogRouter(createCatalogService(catalogRepository));
}
