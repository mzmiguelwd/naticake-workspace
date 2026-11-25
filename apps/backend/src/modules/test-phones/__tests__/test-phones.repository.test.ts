import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TEST_PHONES_FAILURES } from '../test-phones.constants.js';
import { createTestPhonesRepository } from '../test-phones.repository.js';

// Mock the raw query to avoid executing real SQL during the mock transaction
vi.mock('../../../shared/db/raw/queries.js', () => ({
  lockPhoneIdentityRaw: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../../shared/db/prisma-errors.js', () => ({
  isUniqueViolation: (error: { code?: string }) => error?.code === 'P2002',
  isRecordNotFound: (error: { code?: string }) => error?.code === 'P2025',
}));

// Define the mock transaction and injectable database objects
const mockTx = {
  customer: { findUnique: vi.fn() },
  testPhone: { create: vi.fn() },
};

const mockDb = {
  testPhone: {
    findMany: vi.fn(),
    update: vi.fn(),
    deleteMany: vi.fn(),
  },
  // Simulate the $transaction executing the callback by passing our mockTx
  $transaction: vi.fn(async (callback) => callback(mockTx)),
};

// Inject the mock database directly, enforcing the correct type without 'any'
type RepositoryParams = Parameters<typeof createTestPhonesRepository>[0];
const repository = createTestPhonesRepository(mockDb as unknown as RepositoryParams);

const phone = '12345678';
const label = 'Test Label';

/**
 * Factory to simulate known Prisma errors for testing.
 */
const createMockPrismaError = (code: string) => {
  return { code };
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('test phones persistence boundary', () => {
  describe('create()', () => {
    it('returns real_customer status if the phone belongs to a non-test customer', async () => {
      mockTx.customer.findUnique.mockResolvedValueOnce({ isTest: false });

      const result = await repository.create(phone, label);

      expect(result).toEqual({ status: 'real_customer' });
      expect(mockTx.customer.findUnique).toHaveBeenCalledWith({
        where: { phone },
        select: { isTest: true },
      });
      expect(mockTx.testPhone.create).not.toHaveBeenCalled();
    });

    it('returns already_registered if Prisma throws a unique constraint violation', async () => {
      mockTx.customer.findUnique.mockResolvedValueOnce(null);
      mockTx.testPhone.create.mockRejectedValueOnce(createMockPrismaError('P2002'));

      const result = await repository.create(phone, label);

      expect(result).toEqual({ status: 'already_registered' });
    });

    it('creates a test phone successfully', async () => {
      mockTx.customer.findUnique.mockResolvedValueOnce(null);
      const createdPhone = { phone, label, createdAt: new Date() };
      mockTx.testPhone.create.mockResolvedValueOnce(createdPhone);

      const result = await repository.create(phone, label);

      expect(result).toEqual({ status: 'created', testPhone: createdPhone });
      expect(mockTx.testPhone.create).toHaveBeenCalledWith({ data: { phone, label } });
    });
  });

  describe('updateLabel()', () => {
    it('returns null when the record is not found (P2025)', async () => {
      mockDb.testPhone.update.mockRejectedValueOnce(createMockPrismaError('P2025'));

      await expect(repository.updateLabel(phone, label)).resolves.toBeNull();
    });

    it('updates the label successfully', async () => {
      const updatedPhone = { phone, label, createdAt: new Date() };
      mockDb.testPhone.update.mockResolvedValueOnce(updatedPhone);

      await expect(repository.updateLabel(phone, label)).resolves.toEqual(updatedPhone);
      expect(mockDb.testPhone.update).toHaveBeenCalledWith({
        where: { phone },
        data: { label },
      });
    });
  });

  describe('remove()', () => {
    it('returns true if rows were deleted', async () => {
      mockDb.testPhone.deleteMany.mockResolvedValueOnce({ count: 1 });
      await expect(repository.remove(phone)).resolves.toBe(true);
    });

    it('returns false if no rows were deleted', async () => {
      mockDb.testPhone.deleteMany.mockResolvedValueOnce({ count: 0 });
      await expect(repository.remove(phone)).resolves.toBe(false);
    });
  });

  describe('error handling and privacy', () => {
    it('never propagates sensitive database errors from any operation', async () => {
      const secretError = '12345678 private label connection error';

      mockDb.testPhone.findMany.mockRejectedValueOnce(new Error(secretError));
      const listPromise = repository.list();
      await expect(listPromise).rejects.toThrowError(TEST_PHONES_FAILURES.list);
      await expect(listPromise).rejects.not.toThrowError(secretError);

      mockDb.$transaction.mockRejectedValueOnce(new Error(secretError));
      await expect(repository.create(phone, label)).rejects.toThrowError(
        TEST_PHONES_FAILURES.create,
      );

      mockDb.testPhone.update.mockRejectedValueOnce(new Error(secretError));
      await expect(repository.updateLabel(phone, label)).rejects.toThrowError(
        TEST_PHONES_FAILURES.updateLabel,
      );

      mockDb.testPhone.deleteMany.mockRejectedValueOnce(new Error(secretError));
      await expect(repository.remove(phone)).rejects.toThrowError(TEST_PHONES_FAILURES.remove);
    });
  });
});
