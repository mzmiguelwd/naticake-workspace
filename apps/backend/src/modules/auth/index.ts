/** Public API of the auth module: what other modules and app.ts may import. */
export { invalidateRoleCache, invalidateUserCache } from './auth.cache.js';
export { authenticate, requireAdmin, requirePermission } from './auth.middleware.js';
export type { RequestUser } from './auth.middleware.js';
export { createAuthModule } from './auth.module.js';
export { hasPermission } from './auth.permissions.js';
