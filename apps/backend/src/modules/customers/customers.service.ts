import type { Prisma } from '../../generated/prisma/client.js';
import type { DataScope } from '../../shared/context/index.js';
import { getDataScope, tryGetRequestContext } from '../../shared/context/index.js';
import { customersErrors } from './customers.errors.js';
import * as identityRepository from './customers.identity.repository.js';
import * as customersRepository from './customers.repository.js';
import { findOrCreateCustomerSchema, type UpdateCustomerInput } from './customers.schemas.js';
import type {
  CustomerDetailDto,
  CustomerDto,
  CustomerIdentitySession,
  PaginatedCustomersDto,
  SearchCustomersQuery,
} from './customers.types.js';

/** `actorIsTest` is undefined for system callers (bot, jobs): they have no request context. */
function assertSameScope(customerIsTest: boolean, actorIsTest: boolean | undefined): void {
  if (actorIsTest !== undefined && actorIsTest !== customerIsTest) {
    throw customersErrors.scopeMismatch();
  }
}

async function resolveCustomerIdentity(
  identity: CustomerIdentitySession,
  name: string | null,
  actorIsTest: boolean | undefined,
): Promise<CustomerDto> {
  const existing = await identity.find();

  if (existing) {
    assertSameScope(existing.isTest, actorIsTest);

    // The name is only ever filled in, never overwritten.
    return name !== null && existing.name === null ? identity.assignName(name) : existing;
  }

  const isTest = actorIsTest === true || (await identity.isTestPhone());
  assertSameScope(isTest, actorIsTest);

  return identity.create(name, isTest);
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

  return identityRepository.withPhoneIdentity(input.phone, (identity) =>
    resolveCustomerIdentity(identity, input.name, actorIsTest),
  );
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

  return identityRepository.withPhoneIdentityInTransaction(tx, input.phone, (identity) =>
    resolveCustomerIdentity(identity, input.name, scope.isTest),
  );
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

export async function updateCustomer(
  currentPhone: string,
  input: UpdateCustomerInput,
  changedById: string | null,
): Promise<CustomerDto> {
  return customersRepository.updateCustomerProfile({
    currentPhone,
    nextPhone: input.phone,
    nextName: input.name,
    reason: input.reason,
    scope: getDataScope(),
    changedById,
  });
}

/** Reason recorded in the customer's history when they name themselves in WhatsApp. */
const CHAT_NAME_REASON = 'Nombre indicado por el cliente en WhatsApp';

/**
 * The customer told the bot their name (their WhatsApp profile name may be "." or an emoji).
 * Recorded in the customer's history like any other change, with no staff member as author.
 */
export async function setCustomerNameFromChat(input: {
  phone: string;
  isTest: boolean;
  name: string;
}): Promise<void> {
  await customersRepository.updateCustomerProfile({
    currentPhone: input.phone,
    nextName: input.name,
    reason: CHAT_NAME_REASON,
    scope: { isTest: input.isTest },
    changedById: null,
  });
}
