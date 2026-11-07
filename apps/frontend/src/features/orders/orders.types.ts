export type OrderStatus =
  'PENDING_PAYMENT' | 'PAID' | 'IN_PREPARATION' | 'READY' | 'DELIVERED' | 'CANCELLED';
export interface CancellationContext {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  requiresRefundConfirmation: boolean;
}
export interface CancelInput {
  reason: string;
  refundConfirmed?: boolean;
}
export const statusLabels: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Pendiente de pago',
  PAID: 'Pagado',
  IN_PREPARATION: 'En preparación',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};
