import { requestContextStore } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { executeTransition, validateTransition } from './order-state-machine.js';
import { cancelOrderSchema } from './orders.schemas.js';
import type {
  CancelInput,
  OrderScope,
  OrdersRepository,
  PublishOrderRemoved,
} from './orders.types.js';

function scope(): OrderScope {
  const context = requestContextStore.get();
  if (context.actor !== 'user' || !context.userId) throw httpErrors.unauthorized();
  // Deliberately independent of client-controlled sandbox flags until HT-10 is integrated.
  return { userId: context.userId, isTest: context.systemRole === 'DEV' };
}
export function createOrdersService(
  repository: OrdersRepository,
  publish?: PublishOrderRemoved,
  publicationFailed?: () => void,
) {
  return {
    async cancellationContext(orderNumber: number) {
      const result = await repository.cancellationContext(orderNumber, scope());
      if (!result) throw httpErrors.notFound('Pedido no encontrado');
      return result;
    },
    async cancel(id: string, input: CancelInput) {
      const authorized = scope();
      const validated = cancelOrderSchema.parse(input);
      const result = await repository.transaction(async (tx) => {
        const order = await tx.findOrder(id, authorized);
        if (!order) throw httpErrors.notFound('Pedido no encontrado');
        validateTransition(order.status, 'CANCELLED');
        if ((await tx.hasConfirmedPayments(id, authorized)) && validated.refundConfirmed !== true) {
          throw httpErrors.unprocessable(
            'REFUND_REQUIRED',
            'Confirma que ya devolviste externamente todos los pagos confirmados',
          );
        }
        const at = new Date();
        await executeTransition(
          tx,
          {
            id,
            from: order.status,
            to: 'CANCELLED',
            reason: validated.reason,
            at,
            scope: authorized,
          },
          () => tx.refundConfirmedPayments(id, authorized),
        );
        return {
          id: order.id,
          orderNumber: order.orderNumber,
          status: 'CANCELLED' as const,
          cancelledAt: at,
        };
      });
      if (publish) {
        try {
          await publish({
            type: 'order.removed',
            id: result.id,
            orderNumber: result.orderNumber,
            status: 'CANCELLED',
            isTest: authorized.isTest,
          });
        } catch {
          publicationFailed?.();
        }
      }
      return result;
    },
  };
}
export type OrdersService = ReturnType<typeof createOrdersService>;
