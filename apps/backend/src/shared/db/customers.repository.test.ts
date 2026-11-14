import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { createCustomersRepository } from '../../modules/customers/customers.repository.js';
import { createTestPhonesRepository } from '../../modules/test-phones/test-phones.repository.js';
import { prisma } from './prisma.js';
import { lockPhoneIdentityRaw } from './raw/queries.js';

vi.mock('./prisma.js', () => ({
  prisma: {
    $transaction: vi.fn(),
    customer: {
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    testPhone: { findUnique: vi.fn(), create: vi.fn() },
  },
}));
vi.mock('./raw/queries.js', () => ({ lockPhoneIdentityRaw: vi.fn() }));
const phone = '573001112233';
const repository = createCustomersRepository();
const known = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('private data', {
    code,
    clientVersion: '7',
  });
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation(
    async (operation) =>
      (operation as unknown as (tx: typeof prisma) => Promise<unknown>)(prisma) as never,
  );
});
describe('HU-08 transactional persistence (mock database)', () => {
  it('locks before every identity read and write in a ReadCommitted transaction', async () => {
    vi.mocked(prisma.customer.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.testPhone.findUnique).mockResolvedValue(null);
    await repository.withPhoneIdentity(phone, async (identity) => {
      expect(await identity.find()).toBeNull();
      expect(lockPhoneIdentityRaw).toHaveBeenCalledWith(prisma, phone);
      expect(vi.mocked(lockPhoneIdentityRaw).mock.invocationCallOrder[0]).toBeLessThan(
        vi.mocked(prisma.customer.findUnique).mock.invocationCallOrder[0]!,
      );
      expect(await identity.isTestPhone()).toBe(false);
      await identity.create('Ana', false);
    });
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'ReadCommitted',
    });
    expect(prisma.customer.create).toHaveBeenCalledWith({
      data: { phone, name: 'Ana', isTest: false },
    });
  });
  it('detects a TestPhone without exposing labels', async () => {
    vi.mocked(prisma.testPhone.findUnique).mockResolvedValue({ phone } as never);
    expect(await repository.withPhoneIdentity(phone, (identity) => identity.isTestPhone())).toBe(
      true,
    );
    expect(prisma.testPhone.findUnique).toHaveBeenCalledWith({
      where: { phone },
      select: { phone: true },
    });
  });
  it('conditionally fills the observed empty name and reloads the winning record', async () => {
    await repository.withPhoneIdentity(phone, (identity) => identity.assignName('Ana', '   '));
    expect(prisma.customer.updateMany).toHaveBeenCalledWith({
      where: { phone, name: '   ' },
      data: { name: 'Ana' },
    });
    expect(prisma.customer.findUniqueOrThrow).toHaveBeenCalledWith({ where: { phone } });
  });
  it.each(['P2002', 'P2034'])('retries the whole transaction on %s', async (code) => {
    vi.mocked(prisma.customer.findUnique)
      .mockRejectedValueOnce(known(code))
      .mockResolvedValue(null);
    await expect(
      repository.withPhoneIdentity(phone, (identity) => identity.find()),
    ).resolves.toBeNull();
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    expect(lockPhoneIdentityRaw).toHaveBeenCalledTimes(2);
  });
  it('bounds conflict retries and produces a controlled error without personal data', async () => {
    vi.mocked(prisma.customer.findUnique).mockRejectedValue(known('P2034'));
    await expect(
      repository.withPhoneIdentity(phone, (identity) => identity.find()),
    ).rejects.toMatchObject({
      status: 409,
      code: 'CUSTOMER_CONFLICT',
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(3);
  });
  it('sanitizes unexpected persistence errors', async () => {
    vi.mocked(prisma.customer.findUnique).mockRejectedValue(new Error(phone));
    await expect(
      repository.withPhoneIdentity(phone, (identity) => identity.find()),
    ).rejects.toMatchObject({
      message: 'No fue posible resolver la identidad del cliente',
    });
  });
  it('does not access identity data if lock acquisition fails', async () => {
    vi.mocked(lockPhoneIdentityRaw).mockRejectedValue(new Error('lock failed'));
    await expect(
      repository.withPhoneIdentity(phone, (identity) => identity.find()),
    ).rejects.toThrow();
    expect(prisma.customer.findUnique).not.toHaveBeenCalled();
  });
  it('HU-05 rechecks a newly real identity under the same lock before registration', async () => {
    vi.mocked(prisma.customer.findUnique).mockResolvedValue({ isTest: false } as never);
    const testPhones = createTestPhonesRepository();
    await expect(testPhones.create(phone, null)).rejects.toMatchObject({
      status: 409,
      code: 'PHONE_IN_USE_BY_REAL_CUSTOMER',
    });
    expect(lockPhoneIdentityRaw).toHaveBeenCalledWith(prisma, phone);
    expect(prisma.testPhone.create).not.toHaveBeenCalled();
    expect(vi.mocked(lockPhoneIdentityRaw).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(prisma.customer.findUnique).mock.invocationCallOrder[0]!,
    );
  });
  it.each([null, { isTest: true }])(
    'HU-05 registers allowed identities %j under lock',
    async (customer) => {
      vi.mocked(prisma.customer.findUnique).mockResolvedValue(customer as never);
      await createTestPhonesRepository().create(phone, 'test');
      expect(lockPhoneIdentityRaw).toHaveBeenCalledWith(prisma, phone);
      expect(prisma.testPhone.create).toHaveBeenCalledWith({ data: { phone, label: 'test' } });
    },
  );
});
