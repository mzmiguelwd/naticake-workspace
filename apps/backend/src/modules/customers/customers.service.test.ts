import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createCustomersService } from './customers.service.js';
import type { Customer, CustomerIdentitySession, CustomersRepository } from './customers.types.js';
import {
  RequestContextManager,
  runInSystemContext,
  getRequestContext,
} from '../../shared/context/index.js';
import type { RequestContext } from '../../shared/context/index.js';

const phone = '573001112233';
const record = (name: string | null = null, isTest = false): Customer => ({
  phone,
  name,
  isTest,
  createdAt: new Date(),
  updatedAt: new Date(),
  firstOrderAt: null,
  lastOrderAt: null,
  totalOrders: 0,
});
let context: RequestContext;
const identity: CustomerIdentitySession = {
  find: vi.fn(),
  isTestPhone: vi.fn(),
  create: vi.fn(),
  assignName: vi.fn(),
};
const repository: CustomersRepository = {
  withPhoneIdentity: vi.fn(async (_phone, operation) => operation(identity)),
};
const service = createCustomersService(repository, () => context);
beforeEach(() => {
  vi.clearAllMocks();
  context = {
    actor: 'system',
    userId: null,
    systemRole: null,
    isSandbox: false,
    requestId: 'test',
  };
  vi.mocked(identity.find).mockResolvedValue(null);
  vi.mocked(identity.isTestPhone).mockResolvedValue(false);
  vi.mocked(identity.create).mockImplementation(async (name, isTest) => record(name, isTest));
  vi.mocked(identity.assignName).mockImplementation(async (name) => record(name));
});
describe('HU-08 internal service', () => {
  it('creates a customer using the shared normalizer', async () => {
    expect(await service.findOrCreateCustomer(' +57 300 111 2233 ')).toMatchObject({
      phone,
      name: null,
      isTest: false,
    });
    expect(repository.withPhoneIdentity).toHaveBeenCalledWith(phone, expect.any(Function));
    expect(identity.create).toHaveBeenCalledWith(null, false);
  });
  it.each(['123', '', '0573001112233', '57-300-111-2233', 'abc', '1234567890123456'])(
    'rejects invalid phone %s before persistence',
    async (value) => {
      await expect(service.findOrCreateCustomer(value)).rejects.toMatchObject({ status: 422 });
      expect(repository.withPhoneIdentity).not.toHaveBeenCalled();
    },
  );
  it('reuses a historical test identity without consulting TestPhone or replacing its name', async () => {
    const customer = record('Ana', true);
    vi.mocked(identity.find).mockResolvedValue(customer);
    expect(await service.findOrCreateCustomer(phone, 'Other')).toBe(customer);
    expect(identity.assignName).not.toHaveBeenCalled();
    expect(identity.isTestPhone).not.toHaveBeenCalled();
    expect(identity.create).not.toHaveBeenCalled();
  });
  it.each([null, '', '   '])(
    'fills a missing name %j preserving meaningful input',
    async (name) => {
      vi.mocked(identity.find).mockResolvedValue(record(name));
      await service.findOrCreateCustomer(phone, '  María  José ');
      expect(identity.assignName).toHaveBeenCalledWith('  María  José ', name);
    },
  );
  it.each([undefined, null, '', ' \t '])('treats input name %j as absent', async (name) => {
    await service.findOrCreateCustomer(phone, name);
    expect(identity.create).toHaveBeenCalledWith(null, false);
  });
  it('classifies TestPhone as test', async () => {
    vi.mocked(identity.isTestPhone).mockResolvedValue(true);
    expect((await service.findOrCreateCustomer(phone)).isTest).toBe(true);
  });
  it('honors internally established system sandbox', async () => {
    const systemService = createCustomersService(repository, getRequestContext);
    await runInSystemContext(() => systemService.findOrCreateCustomer(phone), { isSandbox: true });
    expect(identity.create).toHaveBeenCalledWith(null, true);
  });
  it.each(['ADMIN', null] as const)(
    'ignores header-derived sandbox for user role %s',
    async (systemRole) => {
      context = { ...context, actor: 'user', userId: 'user', systemRole, isSandbox: true };
      expect((await service.findOrCreateCustomer(phone)).isTest).toBe(false);
    },
  );
  it('forces DEV into test scope even with sandbox false', async () => {
    context = { ...context, actor: 'user', userId: 'dev', systemRole: 'DEV', isSandbox: false };
    expect((await service.findOrCreateCustomer(phone)).isTest).toBe(true);
  });
  it.each([true, false])(
    'hides existing customers outside user scope %s before writes',
    async (isTest) => {
      context = { ...context, actor: 'user', userId: 'user', systemRole: isTest ? null : 'DEV' };
      vi.mocked(identity.find).mockResolvedValue(record(null, isTest));
      await expect(service.findOrCreateCustomer(phone, 'Ana')).rejects.toMatchObject({
        status: 404,
      });
      expect(identity.assignName).not.toHaveBeenCalled();
    },
  );
  it('rejects real-user creation reserved for tests', async () => {
    context = { ...context, actor: 'user', userId: 'user' };
    vi.mocked(identity.isTestPhone).mockResolvedValue(true);
    await expect(service.findOrCreateCustomer(phone)).rejects.toMatchObject({
      status: 409,
      code: 'CUSTOMER_SCOPE_CONFLICT',
    });
    expect(identity.create).not.toHaveBeenCalled();
  });
  it('rejects missing user identity and absent internal context', async () => {
    context = { ...context, actor: 'user' };
    await expect(service.findOrCreateCustomer(phone)).rejects.toMatchObject({ status: 401 });
    const store = new RequestContextManager();
    await expect(
      createCustomersService(repository, () => store.get()).findOrCreateCustomer(phone),
    ).rejects.toThrow('No request context');
    expect(repository.withPhoneIdentity).not.toHaveBeenCalled();
  });
  it.each([null, 'DEV'] as const)('reuses the permitted user scope %s', async (role) => {
    context = { ...context, actor: 'user', userId: 'user', systemRole: role };
    const customer = record(null, role === 'DEV');
    vi.mocked(identity.find).mockResolvedValue(customer);
    expect(await service.findOrCreateCustomer(phone)).toBe(customer);
    expect(identity.assignName).not.toHaveBeenCalled();
  });
  it('preserves a real system identity despite system sandbox', async () => {
    context.isSandbox = true;
    const customer = record('Ana', false);
    vi.mocked(identity.find).mockResolvedValue(customer);
    expect(await service.findOrCreateCustomer(phone)).toBe(customer);
    expect(identity.create).not.toHaveBeenCalled();
  });
  it('rejects invalid runtime input types before persistence', async () => {
    await expect(service.findOrCreateCustomer(123 as never)).rejects.toMatchObject({
      name: 'ZodError',
    });
    await expect(service.findOrCreateCustomer(phone, {} as never)).rejects.toMatchObject({
      name: 'ZodError',
    });
    expect(repository.withPhoneIdentity).not.toHaveBeenCalled();
  });
  it('propagates persistence failure without another write', async () => {
    vi.mocked(identity.find).mockRejectedValueOnce(new Error('unavailable'));
    await expect(service.findOrCreateCustomer(phone)).rejects.toThrow('unavailable');
    expect(identity.create).not.toHaveBeenCalled();
  });
  it('simulates concurrent idempotence and first-name assignment in memory', async () => {
    // This fake tests orchestration, not physical PostgreSQL concurrency.
    let customer: Customer | null = null;
    let queue = Promise.resolve();
    let creates = 0;
    const serialized: CustomersRepository = {
      withPhoneIdentity: async (_phone, operation) => {
        const previous = queue;
        let release!: () => void;
        queue = new Promise<void>((resolve) => {
          release = resolve;
        });
        await previous;
        try {
          return await operation({
            find: async () => customer,
            isTestPhone: async () => false,
            create: async (name, isTest) => {
              creates++;
              customer = record(name, isTest);
              return customer;
            },
            assignName: async (name) => {
              customer = { ...customer!, name };
              return customer;
            },
          });
        } finally {
          release();
        }
      },
    };
    const concurrentService = createCustomersService(serialized, () => context);
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        concurrentService.findOrCreateCustomer(phone, `Name ${i}`),
      ),
    );
    expect(creates).toBe(1);
    expect(results.every((result) => result.name === 'Name 0')).toBe(true);
    expect(await concurrentService.findOrCreateCustomer(phone, 'Other')).toMatchObject({
      name: 'Name 0',
    });
  });
});
