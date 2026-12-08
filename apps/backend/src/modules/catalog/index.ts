/** Public API of the catalog module: what app.ts and other modules may import. */
export { UPLOADS_PUBLIC_PREFIX, UPLOADS_ROUTE } from './catalog.constants.js';
export { CATALOG_EVENTS, catalogEvents } from './catalog.events.js';
export type { CatalogModuleOptions } from './catalog.module.js';
export { createCatalogModule } from './catalog.module.js';
export { isProductMutation } from './catalog.routes.js';
export { getMenu, listProducts } from './catalog.service.js';
export type { CategoryDto, ProductDto } from './catalog.types.js';
