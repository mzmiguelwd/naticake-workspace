import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { lockPhoneIdentityRaw } from '../../shared/db/raw/queries.js';
import { AppError, httpErrors } from '../../shared/errors/app-error.js';
import { testPhoneDuplicate } from './test-phones.errors.js';
import type { TestPhonesRepository } from './test-phones.types.js';

/** This dependency is private to the repository; no unrestricted client is exported. */
export function createTestPhonesRepository(
  db: Pick<typeof prisma, 'customer' | 'testPhone' | '$transaction'> = prisma,
): TestPhonesRepository {
  return {
    async classifyPhone(phone) {
      // HT-10 must preserve this exact-identity check through a controlled internal adapter.
      const customer = await db.customer
        .findUnique({ where: { phone }, select: { isTest: true } })
        .catch(() => {
          throw new Error('No fue posible comprobar la identidad del teléfono');
        });
      return customer === null ? 'ABSENT' : customer.isTest ? 'TEST' : 'REAL';
    },
    list: () =>
      db.testPhone.findMany({ orderBy: [{ createdAt: 'desc' }, { phone: 'asc' }] }).catch(() => {
        throw new Error('No fue posible listar los teléfonos de prueba');
      }),
    async create(phone, label) {
      try {
        return await db.$transaction(
          async (tx) => {
            await lockPhoneIdentityRaw(tx, phone);
            const customer = await tx.customer.findUnique({
              where: { phone },
              select: { isTest: true },
            });
            if (customer && !customer.isTest) {
              throw httpErrors.conflict(
                'PHONE_IN_USE_BY_REAL_CUSTOMER',
                'El teléfono no puede registrarse como prueba porque pertenece a un cliente real',
              );
            }
            return tx.testPhone.create({ data: { phone, label } });
          },
          { isolationLevel: 'ReadCommitted' },
        );
      } catch (error) {
        if (error instanceof AppError) throw error;
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
          throw testPhoneDuplicate();
        // Do not log raw database errors: they may contain phones or labels.
        // eslint-disable-next-line preserve-caught-error -- Raw Prisma causes can expose phone and label in logs.
        throw new Error('No fue posible registrar el teléfono de prueba');
      }
    },
    async updateLabel(phone, label) {
      try {
        return await db.testPhone.update({ where: { phone }, data: { label } });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025')
          return null;
        // eslint-disable-next-line preserve-caught-error -- Raw Prisma causes can expose phone and label in logs.
        throw new Error('No fue posible actualizar el teléfono de prueba');
      }
    },
    async remove(phone) {
      const result = await db.testPhone.deleteMany({ where: { phone } }).catch(() => {
        throw new Error('No fue posible retirar el teléfono de prueba');
      });
      return result.count > 0;
    },
  };
}
