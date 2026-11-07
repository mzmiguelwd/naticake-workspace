import { prisma } from '../../shared/db/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError, httpErrors } from '../../shared/errors/app-error.js';
import type { OrdersRepository } from './orders.types.js';
const select = { id: true, orderNumber: true, status: true } as const;
export function createOrdersRepository(db = prisma): OrdersRepository {
  return {
    async cancellationContext(orderNumber, scope) {
      const order = await db.order
        .findFirst({
          where: { orderNumber, isTest: scope.isTest },
          select: {
            ...select,
            payments: { where: { status: 'CONFIRMED' }, select: { id: true }, take: 1 },
          },
        })
        .catch(() => {
          throw new Error('No fue posible consultar el pedido');
        });
      if (!order) return null;
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        requiresRefundConfirmation: order.payments.length > 0,
      };
    },
    async transaction(work) {
      try {
        return await db.$transaction(
          async (tx) =>
            work({
              findOrder: (id, scope) =>
                tx.order.findFirst({ where: { id, isTest: scope.isTest }, select }),
              hasConfirmedPayments: async (id, scope) =>
                (await tx.payment.count({
                  where: { orderId: id, status: 'CONFIRMED', order: { isTest: scope.isTest } },
                })) > 0,
              applyTransition: async (write) =>
                (
                  await tx.order.updateMany({
                    where: { id: write.id, isTest: write.scope.isTest, status: write.from },
                    data: { status: write.to, cancelledAt: write.at },
                  })
                ).count === 1,
              refundConfirmedPayments: async (id, scope) => {
                await tx.payment.updateMany({
                  where: { orderId: id, status: 'CONFIRMED', order: { isTest: scope.isTest } },
                  data: { status: 'REFUNDED' },
                });
              },
              recordTransition: async (write) => {
                await tx.orderStatusHistory.create({
                  data: {
                    orderId: write.id,
                    fromStatus: write.from,
                    toStatus: write.to,
                    reason: write.reason,
                    changedById: write.scope.userId,
                    createdAt: write.at,
                  },
                });
              },
            }),
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
          throw httpErrors.conflict(
            'STATE_CONFLICT',
            'El pedido o sus pagos cambiaron. Consulta nuevamente antes de continuar',
          );
        }
        if (error instanceof AppError) throw error;
        // Raw database exceptions can contain reasons or other private values.
        // eslint-disable-next-line preserve-caught-error -- Do not expose arbitrary database contents through logs.
        throw new Error('No fue posible guardar la cancelación');
      }
    },
  };
}
