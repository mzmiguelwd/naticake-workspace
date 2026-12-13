import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Prisma } from '../../../generated/prisma/client.js';

vi.mock('../../../shared/context/index.js', () => ({
  getDataScope: vi.fn(),
  tryGetRequestContext: vi.fn(),
}));

vi.mock('../customers.identity.repository.js', () => ({
  withPhoneIdentity: vi.fn(),
  withPhoneIdentityInTransaction: vi.fn(),
}));

vi.mock('../customers.repository.js', () => ({
  findCustomers: vi.fn(),
  findCustomerDetail: vi.fn(),
}));

import { getDataScope, tryGetRequestContext } from '../../../shared/context/index.js';
import * as identityRepository from '../customers.identity.repository.js';
import * as customersRepository from '../customers.repository.js';
import {
  findOrCreateCustomer,
  findOrCreateCustomerInTransaction,
  getCustomerDetail,
  searchCustomers,
} from '../customers.service.js';
import type { CustomerDto, CustomerIdentitySession } from '../customers.types.js';

const PHONE = '573001234567';

function buildCustomer(overrides: Partial<CustomerDto> = {}): CustomerDto {
  return {
    phone: PHONE,
    name: 'Ana Pérez',
    isTest: false,
    createdAt: new Date('2030-01-01T00:00:00.000Z'),
    updatedAt: new Date('2030-01-01T00:00:00.000Z'),
    firstOrderAt: null,
    lastOrderAt: null,
    totalOrders: 0,
    ...overrides,
  };
}

function createIdentitySession(
  overrides: Partial<CustomerIdentitySession> = {},
): CustomerIdentitySession {
  return {
    find: vi.fn().mockResolvedValue(null),
    isTestPhone: vi.fn().mockResolvedValue(false),
    create: vi.fn().mockImplementation(async (name, isTest) => buildCustomer({ name, isTest })),
    assignName: vi.fn().mockImplementation(async (name) => buildCustomer({ name })),
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getDataScope).mockReturnValue({ isTest: false });
  vi.mocked(tryGetRequestContext).mockReturnValue(undefined);
});

describe('findOrCreateCustomer', () => {
  it('creates a real customer for a system caller when the phone is not a test phone', async () => {
    const identity = createIdentitySession();
    vi.mocked(identityRepository.withPhoneIdentity).mockImplementation((_phone, op) =>
      op(identity),
    );

    const result = await findOrCreateCustomer('+57 300 123 4567', '  Ana Pérez  ');

    expect(identityRepository.withPhoneIdentity).toHaveBeenCalledWith(PHONE, expect.any(Function));
    expect(identity.create).toHaveBeenCalledWith('Ana Pérez', false);
    expect(result).toMatchObject({ phone: PHONE, name: 'Ana Pérez', isTest: false });
  });

  it('creates a test customer for a system caller when the phone is registered as a test phone', async () => {
    const identity = createIdentitySession({
      isTestPhone: vi.fn().mockResolvedValue(true),
    });
    vi.mocked(identityRepository.withPhoneIdentity).mockImplementation((_phone, op) =>
      op(identity),
    );

    const result = await findOrCreateCustomer(PHONE, null);

    expect(identity.create).toHaveBeenCalledWith(null, true);
    expect(result.isTest).toBe(true);
  });

  it('creates a test customer when the authenticated actor is in test mode (DEV)', async () => {
    vi.mocked(tryGetRequestContext).mockReturnValue({
      userId: 'dev-1',
      systemRole: 'DEV',
      isTest: true,
      requestId: 'req-1',
      actor: 'user',
    });
    const identity = createIdentitySession();
    vi.mocked(identityRepository.withPhoneIdentity).mockImplementation((_phone, op) =>
      op(identity),
    );

    const result = await findOrCreateCustomer(PHONE, 'Dev Test');

    expect(identity.create).toHaveBeenCalledWith('Dev Test', true);
    expect(result.isTest).toBe(true);
  });

  it('rejects with CUSTOMER_SCOPE_MISMATCH when a real actor uses a registered test phone', async () => {
    vi.mocked(tryGetRequestContext).mockReturnValue({
      userId: 'staff-1',
      systemRole: null,
      isTest: false,
      requestId: 'req-1',
      actor: 'user',
    });
    const identity = createIdentitySession({
      isTestPhone: vi.fn().mockResolvedValue(true),
    });
    vi.mocked(identityRepository.withPhoneIdentity).mockImplementation((_phone, op) =>
      op(identity),
    );

    await expect(findOrCreateCustomer(PHONE, 'Cliente')).rejects.toMatchObject({
      status: 409,
      code: 'CUSTOMER_SCOPE_MISMATCH',
    });
    expect(identity.create).not.toHaveBeenCalled();
  });

  it('rejects with CUSTOMER_SCOPE_MISMATCH when an existing customer belongs to the other mode', async () => {
    vi.mocked(tryGetRequestContext).mockReturnValue({
      userId: 'dev-1',
      systemRole: 'DEV',
      isTest: true,
      requestId: 'req-1',
      actor: 'user',
    });
    const identity = createIdentitySession({
      find: vi.fn().mockResolvedValue(buildCustomer({ isTest: false })),
    });
    vi.mocked(identityRepository.withPhoneIdentity).mockImplementation((_phone, op) =>
      op(identity),
    );

    await expect(findOrCreateCustomer(PHONE, 'Otro')).rejects.toMatchObject({
      status: 409,
      code: 'CUSTOMER_SCOPE_MISMATCH',
    });
    expect(identity.assignName).not.toHaveBeenCalled();
  });

  it('fills in the name when the existing customer has none', async () => {
    const identity = createIdentitySession({
      find: vi.fn().mockResolvedValue(buildCustomer({ name: null })),
    });
    vi.mocked(identityRepository.withPhoneIdentity).mockImplementation((_phone, op) =>
      op(identity),
    );

    const result = await findOrCreateCustomer(PHONE, 'Nuevo Nombre');

    expect(identity.assignName).toHaveBeenCalledWith('Nuevo Nombre');
    expect(result.name).toBe('Nuevo Nombre');
  });

  it('never overwrites an existing customer name', async () => {
    const existing = buildCustomer({ name: 'Nombre Original' });
    const identity = createIdentitySession({
      find: vi.fn().mockResolvedValue(existing),
    });
    vi.mocked(identityRepository.withPhoneIdentity).mockImplementation((_phone, op) =>
      op(identity),
    );

    const result = await findOrCreateCustomer(PHONE, 'Intento de Cambio');

    expect(identity.assignName).not.toHaveBeenCalled();
    expect(result).toEqual(existing);
  });
});

describe('findOrCreateCustomerInTransaction', () => {
  it('resolves the customer inside the provided transaction and scope', async () => {
    const fakeTx = {} as Prisma.TransactionClient;
    const identity = createIdentitySession();
    vi.mocked(identityRepository.withPhoneIdentityInTransaction).mockImplementation(
      (_tx, _phone, op) => op(identity),
    );

    const result = await findOrCreateCustomerInTransaction(fakeTx, PHONE, 'Cliente', {
      isTest: true,
    });

    expect(identityRepository.withPhoneIdentityInTransaction).toHaveBeenCalledWith(
      fakeTx,
      PHONE,
      expect.any(Function),
    );
    expect(identity.create).toHaveBeenCalledWith('Cliente', true);
    expect(result.isTest).toBe(true);
  });
});

describe('searchCustomers', () => {
  it('delegates to the repository with the active data scope', async () => {
    const paginated = {
      data: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    };
    vi.mocked(getDataScope).mockReturnValue({ isTest: true });
    vi.mocked(customersRepository.findCustomers).mockResolvedValue(paginated);

    await expect(searchCustomers({ page: 1, search: 'Ana' })).resolves.toEqual(paginated);
    expect(customersRepository.findCustomers).toHaveBeenCalledWith(
      { page: 1, search: 'Ana' },
      { isTest: true },
    );
  });
});

describe('getCustomerDetail', () => {
  it('returns the customer detail when found', async () => {
    const detail = {
      phone: PHONE,
      name: 'Ana Pérez',
      firstOrderAt: null,
      lastOrderAt: null,
      totalOrders: 0,
      deliveredOrders: 0,
      createdAt: new Date('2030-01-01T00:00:00.000Z'),
      orders: [],
    };
    vi.mocked(customersRepository.findCustomerDetail).mockResolvedValue(detail);

    await expect(getCustomerDetail(PHONE, true)).resolves.toEqual(detail);
    expect(customersRepository.findCustomerDetail).toHaveBeenCalledWith(
      PHONE,
      { isTest: false },
      true,
    );
  });

  it('throws 404 CUSTOMER_NOT_FOUND when the customer does not exist in scope', async () => {
    vi.mocked(customersRepository.findCustomerDetail).mockResolvedValue(null);

    await expect(getCustomerDetail(PHONE, false)).rejects.toMatchObject({
      status: 404,
      code: 'CUSTOMER_NOT_FOUND',
    });
  });
});
