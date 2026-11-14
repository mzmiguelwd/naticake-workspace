import type { RequestContext } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { customerInputSchema } from './customers.schemas.js';
import type { CustomersRepository } from './customers.types.js';

export function createCustomersService(
  repository: CustomersRepository,
  getContext: () => RequestContext,
) {
  return {
    async findOrCreateCustomer(phone: string, name?: string | null) {
      const input = customerInputSchema.parse({ phone, name });
      const context = getContext();
      if (context.actor === 'user' && !context.userId) throw httpErrors.unauthorized();
      // Authenticated roles, never the header-derived isSandbox, determine user scope.
      const isSandbox = context.actor === 'user' ? context.systemRole === 'DEV' : context.isSandbox;
      return repository.withPhoneIdentity(input.phone, async (identity) => {
        const customer = await identity.find();
        if (customer) {
          if (context.actor === 'user' && customer.isTest !== isSandbox) {
            throw httpErrors.notFound('Cliente no encontrado', 'CUSTOMER_NOT_FOUND');
          }
          if (input.name !== null && !customer.name?.trim()) {
            return identity.assignName(input.name, customer.name);
          }
          return customer;
        }
        const isTest = isSandbox || (await identity.isTestPhone());
        if (context.actor === 'user' && isTest !== isSandbox) {
          throw httpErrors.conflict(
            'CUSTOMER_SCOPE_CONFLICT',
            'El teléfono está reservado para operaciones de prueba',
          );
        }
        return identity.create(input.name, isTest);
      });
    },
  };
}
