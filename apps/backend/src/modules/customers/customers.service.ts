import type { Prisma } from '../../generated/prisma/client.js';
import { getDataScope, tryGetRequestContext } from '../../shared/context/index.js';
import type { DataScope } from '../../shared/context/index.js';
import { customersErrors } from './customers.errors.js';
import * as customersRepository from './customers.repository.js';
import { findOrCreateCustomerSchema } from './customers.schemas.js';
import type {
  CustomerDetailDto,
  CustomerDto,
  PaginatedCustomersDto,
  SearchCustomersQuery,
} from './customers.types.js';

/** `actorIsTest` is undefined for system callers (bot, jobs): they have no request context. */
function assertSameScope(customerIsTest: boolean, actorIsTest: boolean | undefined): void {
  if (actorIsTest !== undefined && actorIsTest !== customerIsTest) {
    throw customersErrors.scopeMismatch();
  }
}

/**
 * Registers a person once by phone (RF-HU08). Used by the POS, orders and the bot.
 * Inside a request, the actor's scope decides the mode and a phone of the other mode is
 * rejected. Without a request context (system), only TestPhone decides.
 */
export async function findOrCreateCustomer(
  phone: string,
  name?: string | null,
): Promise<CustomerDto> {
  const input = findOrCreateCustomerSchema.parse({ phone, name });
  const actorIsTest = tryGetRequestContext()?.isTest;

  return customersRepository.withPhoneIdentity(input.phone, async (identity) => {
    const existing = await identity.find();

    if (existing) {
      assertSameScope(existing.isTest, actorIsTest);

      // The name is only ever filled in, never overwritten (RF-HU08-4).
      return input.name !== null && existing.name === null
        ? identity.assignName(input.name)
        : existing;
    }

    const isTest = actorIsTest === true || (await identity.isTestPhone());
    assertSameScope(isTest, actorIsTest);

    return identity.create(input.name, isTest);
  });
}

/**
 * Resolves a customer inside an existing transaction.
 * The caller owns the transaction and supplies the authenticated data scope.
 */
export async function findOrCreateCustomerInTransaction(
  tx: Prisma.TransactionClient,
  phone: string,
  name: string | null | undefined,
  scope: DataScope,
): Promise<CustomerDto> {
  const input = findOrCreateCustomerSchema.parse({ phone, name });

  return customersRepository.withPhoneIdentityInTransaction(tx, input.phone, async (identity) => {
    const existing = await identity.find();

    if (existing) {
      assertSameScope(existing.isTest, scope.isTest);

      return input.name !== null && existing.name === null
        ? identity.assignName(input.name)
        : existing;
    }

    const isTest = scope.isTest || (await identity.isTestPhone());
    assertSameScope(isTest, scope.isTest);

    return identity.create(input.name, isTest);
  });
}

export function searchCustomers(query: SearchCustomersQuery): Promise<PaginatedCustomersDto> {
  return customersRepository.findCustomers(query, getDataScope());
}

export async function getCustomerDetail(
  phone: string,
  includeTotals: boolean,
): Promise<CustomerDetailDto> {
  const customer = await customersRepository.findCustomerDetail(
    phone,
    getDataScope(),
    includeTotals,
  );

  if (!customer) throw customersErrors.customerNotFound();

  return customer;
}
