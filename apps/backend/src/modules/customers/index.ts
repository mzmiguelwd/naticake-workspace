/** Public API of the customers module: what app.ts and other modules may import. */
export { createCustomersModule } from './customers.module.js';
export {
  findOrCreateCustomer,
  findOrCreateCustomerInTransaction,
  setCustomerNameFromChat,
} from './customers.service.js';
/** Advisory lock per phone, for modules that create customers inside their own transaction. */
export { withPhoneIdentity } from './customers.identity.repository.js';
export type { CustomerDto } from './customers.types.js';
