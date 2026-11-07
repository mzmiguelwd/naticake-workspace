export type OrderStatus =
  'PENDING_PAYMENT' | 'PAID' | 'IN_PREPARATION' | 'READY' | 'DELIVERED' | 'CANCELLED';
export interface OrderSnapshot {
  id: string;
  orderNumber: number;
  status: OrderStatus;
}
export interface CancellationContext extends OrderSnapshot {
  requiresRefundConfirmation: boolean;
}
export interface CancelInput {
  reason: string;
  refundConfirmed?: boolean;
}
export interface OrderScope {
  isTest: boolean;
  userId: string;
}
export interface CancelResult extends OrderSnapshot {
  cancelledAt: Date;
}
export interface TransitionWrite {
  id: string;
  from: OrderStatus;
  to: 'CANCELLED';
  reason: string;
  at: Date;
  scope: OrderScope;
}
export interface OrderTransaction {
  findOrder(id: string, scope: OrderScope): Promise<OrderSnapshot | null>;
  hasConfirmedPayments(id: string, scope: OrderScope): Promise<boolean>;
  applyTransition(write: TransitionWrite): Promise<boolean>;
  refundConfirmedPayments(id: string, scope: OrderScope): Promise<void>;
  recordTransition(write: TransitionWrite): Promise<void>;
}
export interface OrdersRepository {
  cancellationContext(orderNumber: number, scope: OrderScope): Promise<CancellationContext | null>;
  transaction<T>(work: (tx: OrderTransaction) => Promise<T>): Promise<T>;
}
export interface OrderRemovedEvent {
  type: 'order.removed';
  id: string;
  orderNumber: number;
  status: 'CANCELLED';
  isTest: boolean;
}
export type PublishOrderRemoved = (event: OrderRemovedEvent) => Promise<void>;
