import { httpErrors } from '../../shared/errors/app-error.js';
import type { OrderStatus, OrderTransaction, TransitionWrite } from './orders.types.js';

// Add future transitions here with their own guards; this is only the cancellation slice of HT-11.
const cancellationOrigins: ReadonlySet<OrderStatus> = new Set([
  'PENDING_PAYMENT',
  'PAID',
  'IN_PREPARATION',
  'READY',
]);
export function validateTransition(from: OrderStatus, to: 'CANCELLED'): void {
  if (to !== 'CANCELLED' || !cancellationOrigins.has(from)) {
    throw httpErrors.unprocessable(
      'INVALID_TRANSITION',
      'El pedido no se puede cancelar en su estado actual',
    );
  }
}
export async function executeTransition(
  tx: OrderTransaction,
  write: TransitionWrite,
  effects: () => Promise<void>,
): Promise<void> {
  validateTransition(write.from, write.to);
  if (!(await tx.applyTransition(write))) {
    throw httpErrors.conflict(
      'STATE_CONFLICT',
      'El pedido cambió. Consulta su estado antes de continuar',
    );
  }
  await effects();
  await tx.recordTransition(write);
}
