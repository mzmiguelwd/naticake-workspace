/** Public API of the catalog module: what app.ts and other modules may import. */
export { createCatalogModule } from './catalog.module.js';
export type { CatalogModuleOptions } from './catalog.module.js';
export { isProductMutation } from './catalog.routes.js';
export { getMenu } from './catalog.service.js';
export type { CategoryDto, ProductDto } from './catalog.types.js';
