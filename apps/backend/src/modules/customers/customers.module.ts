import { getRequestContext } from '../../shared/context/index.js';
import type { RequestContext } from '../../shared/context/index.js';
import { createCustomersRepository } from './customers.repository.js';
import { createCustomersService } from './customers.service.js';
import type { CustomersRepository } from './customers.types.js';

/** Internal service for future POS and webhook composition; no HTTP routes. */
export function createCustomersModule(
  options: {
    repository?: CustomersRepository;
    getContext?: () => RequestContext;
  } = {},
) {
  return createCustomersService(
    options.repository ?? createCustomersRepository(),
    options.getContext ?? getRequestContext,
  );
}
