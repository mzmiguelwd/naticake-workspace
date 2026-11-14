import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from './prisma.js';
import { createTestPhonesRepository } from '../../modules/test-phones/test-phones.repository.js';

vi.mock('./prisma.js', () => ({
  prisma: {
    $transaction: vi.fn(),
    customer: { findUnique: vi.fn() },
    testPhone: { create: vi.fn(), findMany: vi.fn(), update: vi.fn(), deleteMany: vi.fn() },
  },
}));
const phone = '12345678';
const knownError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('private database data', { code, clientVersion: '7' });
const repository = createTestPhonesRepository();
vi.mock('./raw/queries.js', () => ({ lockPhoneIdentityRaw: vi.fn() }));
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation(
    async (operation) =>
      (operation as unknown as (tx: typeof prisma) => Promise<unknown>)(prisma) as never,
  );
  vi.mocked(prisma.customer.findUnique).mockResolvedValue(null);
});
describe('test phones persistence boundary', () => {
  it.each([
    [null, 'ABSENT'],
    [{ isTest: false }, 'REAL'],
    [{ isTest: true }, 'TEST'],
  ] as const)('classifies only the requested identity %j', async (customer, result) => {
    vi.mocked(prisma.customer.findUnique).mockResolvedValue(customer as never);
    expect(await repository.classifyPhone(phone)).toBe(result);
    expect(prisma.customer.findUnique).toHaveBeenCalledExactlyOnceWith({
      where: { phone },
      select: { isTest: true },
    });
  });
  it('deletes only TestPhone and reports missing rows', async () => {
    vi.mocked(prisma.testPhone.deleteMany)
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    expect(await repository.remove(phone)).toBe(true);
    expect(await repository.remove(phone)).toBe(false);
    expect(prisma.testPhone.deleteMany).toHaveBeenCalledWith({ where: { phone } });
    expect(prisma.customer.findUnique).not.toHaveBeenCalled();
    expect(prisma.testPhone.update).not.toHaveBeenCalled();
  });
  it('translates uniqueness and missing-update errors', async () => {
    vi.mocked(prisma.testPhone.create).mockRejectedValue(knownError('P2002'));
    await expect(repository.create(phone, null)).rejects.toMatchObject({
      status: 409,
      code: 'TEST_PHONE_ALREADY_EXISTS',
    });
    vi.mocked(prisma.testPhone.update).mockRejectedValue(knownError('P2025'));
    await expect(repository.updateLabel(phone, null)).resolves.toBeNull();
  });
  it('updates only label and orders the list deterministically', async () => {
    vi.mocked(prisma.testPhone.update).mockResolvedValue({
      phone,
      label: null,
      createdAt: new Date(),
    });
    vi.mocked(prisma.testPhone.findMany).mockResolvedValue([]);
    await repository.updateLabel(phone, null);
    await repository.list();
    expect(prisma.testPhone.update).toHaveBeenCalledWith({
      where: { phone },
      data: { label: null },
    });
    expect(prisma.testPhone.findMany).toHaveBeenCalledWith({
      orderBy: [{ createdAt: 'desc' }, { phone: 'asc' }],
    });
  });
  it('never propagates sensitive database errors from any operation', async () => {
    const secret = '12345678 private label';
    for (const method of [
      prisma.customer.findUnique,
      prisma.testPhone.findMany,
      prisma.testPhone.create,
      prisma.testPhone.update,
      prisma.testPhone.deleteMany,
    ])
      vi.mocked(method).mockRejectedValue(new Error(secret));
    for (const operation of [
      () => repository.classifyPhone(phone),
      () => repository.list(),
      () => repository.create(phone, 'private label'),
      () => repository.updateLabel(phone, 'private label'),
      () => repository.remove(phone),
    ]) {
      try {
        await operation();
        expect.fail('must reject');
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect(String(error)).not.toContain(secret);
        expect((error as Error).cause).toBeUndefined();
      }
    }
  });
});
