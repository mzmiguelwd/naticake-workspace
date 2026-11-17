/** Public API of the customers module: what app.ts and other modules may import. */
export { createCustomersModule } from './customers.module.js';
export { findOrCreateCustomer } from './customers.service.js';
export type { CustomerDto } from './customers.types.js';
