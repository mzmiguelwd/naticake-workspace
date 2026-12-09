/** Public API of the catalog module: what app.ts and other modules may import. */
export { UPLOADS_PUBLIC_PREFIX, UPLOADS_ROUTE } from './catalog.constants.js';
export { CATALOG_EVENTS, catalogEvents } from './catalog.events.js';
export { createImageLifecycle, type ImageLifecycle } from './catalog.images.js';
export type { CatalogModuleOptions } from './catalog.module.js';
export { createCatalogModule } from './catalog.module.js';
export { isProductMutation } from './catalog.routes.js';
export { getMenu, listProducts } from './catalog.service.js';
export {
  createImageStorage,
  type ImageStorage,
  resolveImageStorageConfig,
  unconfiguredImageStorage,
} from './catalog.storage.js';
export type { CategoryDto, ProductDto, ProductImageInput } from './catalog.types.js';
