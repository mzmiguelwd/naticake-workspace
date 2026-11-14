import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { lockPhoneIdentityRaw } from '../../shared/db/raw/queries.js';
import { AppError, httpErrors } from '../../shared/errors/app-error.js';
import type { CustomersRepository } from './customers.types.js';

export function createCustomersRepository(
  db: Pick<typeof prisma, '$transaction'> = prisma,
): CustomersRepository {
  return {
    async withPhoneIdentity(phone, operation) {
      for (let attempt = 0; ; attempt++) {
        try {
          return await db.$transaction(
            async (tx) => {
              await lockPhoneIdentityRaw(tx, phone);
              return operation({
                find: () => tx.customer.findUnique({ where: { phone } }),
                isTestPhone: async () =>
                  (await tx.testPhone.findUnique({
                    where: { phone },
                    select: { phone: true },
                  })) !== null,
                create: (name, isTest) => tx.customer.create({ data: { phone, name, isTest } }),
                assignName: async (name, previousName) => {
                  // Conditional write also protects against writers outside this protocol.
                  await tx.customer.updateMany({
                    where: { phone, name: previousName },
                    data: { name },
                  });
                  return tx.customer.findUniqueOrThrow({ where: { phone } });
                },
              });
            },
            { isolationLevel: 'ReadCommitted' },
          );
        } catch (error) {
          if (error instanceof AppError) throw error;
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            ['P2002', 'P2034'].includes(error.code)
          ) {
            if (attempt < 2) continue;
            throw httpErrors.conflict(
              'CUSTOMER_CONFLICT',
              'No fue posible resolver el cliente; reintenta',
            );
          }
          // eslint-disable-next-line preserve-caught-error -- Prisma errors may contain personal data.
          throw new Error('No fue posible resolver la identidad del cliente');
        }
      }
    },
  };
}
