import type { Prisma } from '../../generated/prisma/client.js';
import { isRecordNotFound, isUniqueViolation } from '../../shared/db/prisma-errors.js';
import { prisma } from '../../shared/db/prisma.js';
import { lockPhoneIdentityRaw } from '../../shared/db/raw/queries.js';
import { TEST_PHONES_FAILURES } from './test-phones.constants.js';
import type { CreateTestPhoneResult, TestPhonesRepository } from './test-phones.types.js';

const TEST_PHONE_ORDER = [
  { createdAt: 'desc' },
  { phone: 'asc' },
] satisfies Prisma.TestPhoneOrderByWithRelationInput[];

/** This dependency is private to the repository; no unrestricted client is exported. */
export function createTestPhonesRepository(
  db: Pick<typeof prisma, 'testPhone' | '$transaction'> = prisma,
): TestPhonesRepository {
  return {
    list: () =>
      db.testPhone.findMany({ orderBy: TEST_PHONE_ORDER }).catch(() => {
        throw new Error(TEST_PHONES_FAILURES.list);
      }),

    /**
     * The phone lock is shared with customer creation, so a real customer cannot appear
     * between the check and the insert.
     */
    async create(phone, label) {
      try {
        return await db.$transaction(
          async (tx): Promise<CreateTestPhoneResult> => {
            await lockPhoneIdentityRaw(tx, phone);

            const customer = await tx.customer.findUnique({
              where: { phone },
              select: { isTest: true },
            });
            if (customer && !customer.isTest) return { status: 'real_customer' };

            const testPhone = await tx.testPhone.create({ data: { phone, label } });

            return { status: 'created', testPhone };
          },
          { isolationLevel: 'ReadCommitted' },
        );
      } catch (error) {
        if (isUniqueViolation(error)) return { status: 'already_registered' };
        // eslint-disable-next-line preserve-caught-error -- Raw Prisma causes can expose phone and label in logs.
        throw new Error(TEST_PHONES_FAILURES.create);
      }
    },

    async updateLabel(phone, label) {
      try {
        return await db.testPhone.update({ where: { phone }, data: { label } });
      } catch (error) {
        if (isRecordNotFound(error)) return null;
        // eslint-disable-next-line preserve-caught-error -- Raw Prisma causes can expose phone and label in logs.
        throw new Error(TEST_PHONES_FAILURES.updateLabel);
      }
    },

    async remove(phone) {
      const result = await db.testPhone.deleteMany({ where: { phone } }).catch(() => {
        throw new Error(TEST_PHONES_FAILURES.remove);
      });

      return result.count > 0;
    },
  };
}
