import { useState } from 'react';
import {
  Ban,
  Banknote,
  CreditCard,
  Layers,
  MapPin,
  Package,
  PackageCheck,
  Pencil,
  Phone,
  User,
  Calendar,
  History,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { SidePanel } from '../../../components/ui/SidePanel';
import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { toApiError } from '../../../hooks/useRequest';
import { toast } from '../../../lib/toast.store';
import { formatCurrency } from '../../../utils/currency';
import { formatDateTime } from '../../../utils/date';
import { can, useAuthStore } from '../../auth/auth.store';
import { CancelOrderDialog } from './CancelOrderDialog';
import { ordersApi } from '../orders.api';
import { useOrderDetail } from '../orders.hooks';
import type { OrderDetail, PaymentEntry, PaymentMethod, PaymentStatus } from '../orders.types';
import { formatOrderNumber } from '../orders.utils';
import { EditOrderDialog } from './EditOrderDialog';
import { OrderBulkBadge, OrderPaymentBadge, OrderStatusBadge } from './OrderBadges';
import { OrderDetailTimeline } from './OrderDetailTimeline';
import { OrderDetailSkeleton } from './OrderDetailSkeleton';
import { RecordPaymentDialog } from './RecordPaymentDialog';

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  UNSPECIFIED: 'No especificado',
  CASH: 'Efectivo',
  BANK_TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  REJECTED: 'Rechazado',
  REFUNDED: 'Reembolsado',
};

interface OrderDetailPanelProps {
  orderId: string;
  onClose: () => void;
  onOrderUpdated?: () => void | Promise<void>;
  onEdit?: (order: OrderDetail) => void;
  onCancel?: (order: OrderDetail) => void;
  allowEditDelivered?: boolean;
}

/**
 * Order detail as a panel (side sheet on desktop, full screen on phones). Edit, cancel, pay
 * and deliver open as dialogs over it; the panel itself never opens another panel.
 */
export function OrderDetailPanel({
  orderId,
  onClose,
  onOrderUpdated,
  onEdit,
  onCancel,
  allowEditDelivered = false,
}: Readonly<OrderDetailPanelProps>) {
  const auth = useAuthStore();
  const canViewFinancials = can(auth, 'orders:view_financials');
  const canConfirmPayments = can(auth, 'payments:confirm');
  const canDeliverOrders = can(auth, 'orders:deliver');
  const canEditOrders = can(auth, 'orders:edit');
  const canCancelOrders = can(auth, 'orders:cancel');

  const { order, isLoading, error, refresh } = useOrderDetail(orderId);

  const [isEditing, setIsEditing] = useState(false);

  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [isDeliverOpen, setIsDeliverOpen] = useState(false);
  const [isDelivering, setIsDelivering] = useState(false);
  const [deliverError, setDeliverError] = useState<string | null>(null);

  const title = order ? `Pedido ${formatOrderNumber(order)}` : 'Detalle del pedido';

  const syncAfterMutation = async () => {
    await Promise.all([refresh(), Promise.resolve(onOrderUpdated?.())]);
  };

  const handleConfirmDeliver = async () => {
    if (!order) return;
    setIsDelivering(true);
    setDeliverError(null);

    try {
      await ordersApi.deliver(order.id);
      toast.success(`Pedido ${formatOrderNumber(order)} marcado como entregado.`);
      setIsDeliverOpen(false);
      await syncAfterMutation();
    } catch (err) {
      setDeliverError(toApiError(err, 'No se pudo marcar el pedido como entregado.').message);
    } finally {
      setIsDelivering(false);
    }
  };

  const handleConfirmPayment = async (payments: PaymentEntry[]) => {
    if (!order) return;
    setIsPaying(true);
    setPaymentError(null);

    try {
      await ordersApi.recordPayments(order.id, { payments });
      setIsPaymentOpen(false);
      await syncAfterMutation();
      toast.success(`Pago registrado en el pedido ${formatOrderNumber(order)}.`);
    } catch (err) {
      setPaymentError(toApiError(err, 'No fue posible registrar el pago.').message);
    } finally {
      setIsPaying(false);
    }
  };

  const handleConfirmCancel = async (reason: string, refundConfirmed: boolean) => {
    if (!order) return;
    setIsCanceling(true);
    setCancelError(null);

    try {
      await ordersApi.cancel(order.id, { reason, refundConfirmed });
      toast.success(`Pedido ${formatOrderNumber(order)} anulado.`);
      setIsCancelOpen(false);
      await syncAfterMutation();
    } catch (err) {
      setCancelError(toApiError(err, 'No se pudo anular el pedido.').message);
    } finally {
      setIsCanceling(false);
    }
  };

  let customerLabel = '';
  if (order) {
    customerLabel =
      order.customerName ?? (order.isBulkEntry ? 'Registro en bloque' : 'Cliente mostrador');
  }

  const confirmedPaid =
    order?.payments
      ?.filter((p) => p.status === 'CONFIRMED')
      .reduce((sum, p) => sum + p.amount, 0) ?? 0;

  const balance =
    order?.total !== undefined
      ? Math.max(0, Math.round((order.total - confirmedPaid) * 100) / 100)
      : 0;

  const isNotCancelled = order !== null && order.status !== 'CANCELLED';
  const canDeliver = isNotCancelled && canDeliverOrders && order.status !== 'DELIVERED';
  const canPay =
    isNotCancelled &&
    canConfirmPayments &&
    canViewFinancials &&
    order.paymentStatus !== 'PAID' &&
    balance > 0;
  const canEdit =
    isNotCancelled && canEditOrders && (allowEditDelivered || order.status !== 'DELIVERED');
  const canCancel = isNotCancelled && canCancelOrders;

  const hasOperationalActions = canPay || canDeliver;
  const hasAdminActions = canEdit || canCancel;
  const hasAnyAction = hasOperationalActions || hasAdminActions;

  const renderBody = () => {
    if (isLoading && !order) return <OrderDetailSkeleton />;

    if (error && !order) {
      return <ErrorState message={error.message} onRetry={() => void refresh()} />;
    }

    if (!order) {
      return <EmptyState title="No se encontró el pedido" />;
    }

    const initialHistoryEntry = order.statusHistory.find((entry) => entry.fromStatus === null);
    const recordedInSystemAt = initialHistoryEntry?.createdAt ?? null;
    const isBackdated =
      recordedInSystemAt !== null &&
      Math.abs(Date.parse(recordedInSystemAt) - Date.parse(order.createdAt)) > 5 * 60_000;

    return (
      <div className="flex flex-col gap-5">
        {/* Badges de estado */}
        <div className="-mt-1 flex flex-wrap items-center gap-2">
          {order.isBulkEntry && <OrderBulkBadge />}
          <OrderStatusBadge status={order.status} />
          {isNotCancelled && <OrderPaymentBadge paymentStatus={order.paymentStatus} />}
        </div>

        {/* Barra de acciones: operativas arriba / administrativas abajo en móvil */}
        {hasAnyAction && (
          <div className="flex flex-col gap-2.5 rounded-xl border border-surface-variant/20 bg-surface-container-low/60 p-3 sm:flex-row sm:items-center sm:justify-between">
            {hasOperationalActions && (
              <div className="flex flex-wrap items-center gap-2">
                {canPay && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={Banknote}
                    onClick={() => {
                      setPaymentError(null);
                      setIsPaymentOpen(true);
                    }}
                  >
                    Cobrar
                  </Button>
                )}
                {canDeliver && (
                  <Button
                    size="sm"
                    variant="soft"
                    icon={PackageCheck}
                    onClick={() => {
                      setDeliverError(null);
                      setIsDeliverOpen(true);
                    }}
                  >
                    Entregar
                  </Button>
                )}
              </div>
            )}

            {hasAdminActions && (
              <div
                className={`flex flex-wrap items-center gap-2 ${
                  hasOperationalActions
                    ? 'border-t border-surface-variant/20 pt-2.5 sm:border-t-0 sm:pt-0'
                    : ''
                }`}
              >
                {canEdit && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Pencil}
                    onClick={() => (onEdit ? onEdit(order) : setIsEditing(true))}
                  >
                    Editar
                  </Button>
                )}
                {canCancel && (
                  <Button
                    size="sm"
                    variant="dangerGhost"
                    icon={Ban}
                    onClick={() => {
                      if (onCancel) {
                        onCancel(order);
                      } else {
                        setCancelError(null);
                        setIsCancelOpen(true);
                      }
                    }}
                  >
                    Anular
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {order.isBulkEntry && (
          <div className="flex items-start gap-2.5 rounded-xl border border-surface-variant/30 bg-surface-container-low/70 px-3.5 py-2.5 text-xs text-on-surface-variant">
            <Layers
              className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-on-surface">Venta registrada en bloque.</strong>{' '}
              Suma a ingresos y productos vendidos, pero se excluye del ticket promedio y tiempos de
              cocina.
            </p>
          </div>
        )}

        {/* Resumen de cliente y entrega */}
        <section className="space-y-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest p-4 text-sm shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant">
                <User className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Cliente
                </p>
                <p className="mt-0.5 truncate font-bold text-on-surface">{customerLabel}</p>
                {order.customerPhone && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums text-on-surface-variant">
                    <Phone className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                    <span>{order.customerPhone}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-surface-variant/20 pt-3 sm:border-t-0 sm:pt-0 sm:text-right">
              <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant sm:justify-end">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Modalidad
              </p>
              <p className="mt-0.5 font-bold text-on-surface">
                {order.deliveryMethod === 'PICKUP' ? 'Recoge en tienda' : 'Envío a domicilio'}
              </p>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {formatDateTime(order.scheduledFor)}
              </p>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-3 border-t border-surface-variant/20 pt-3 ${
              isBackdated ? 'sm:grid-cols-2' : ''
            }`}
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <Calendar className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                <span>{isBackdated ? 'Fecha de venta' : 'Registrado'}</span>
              </p>
              <p className="mt-0.5 text-xs font-semibold tabular-nums text-on-surface">
                {formatDateTime(order.createdAt)}
              </p>
            </div>

            {isBackdated && recordedInSystemAt && (
              <div className="min-w-0 sm:text-right">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant sm:justify-end">
                  <History className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                  <span>Ingresado en sistema</span>
                </p>
                <p className="mt-0.5 text-xs font-semibold tabular-nums text-on-surface-variant">
                  {formatDateTime(recordedInSystemAt)}
                </p>
              </div>
            )}
          </div>

          {(order.deliveryAddress || order.deliveryNotes) && (
            <div className="space-y-1 border-t border-surface-variant/20 pt-2.5 text-xs text-on-surface-variant">
              {order.deliveryAddress && (
                <p>
                  <strong className="font-semibold text-on-surface">Dirección:</strong>{' '}
                  {order.deliveryAddress}
                </p>
              )}
              {order.deliveryNotes && (
                <p>
                  <strong className="font-semibold text-on-surface">Notas:</strong>{' '}
                  {order.deliveryNotes}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Productos y desglose financiero */}
        <section>
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-on-surface">
            <Package className="h-4 w-4 text-primary" aria-hidden="true" /> Productos
          </h3>
          <ul className="flex flex-col gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest p-4 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-2">
                <span className="flex items-start gap-2.5">
                  <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold tabular-nums text-primary">
                    {item.quantity}x
                  </span>
                  <span className="mt-0.5 font-medium text-on-surface">{item.name}</span>
                </span>
                {item.lineTotal !== undefined && (
                  <span className="mt-0.5 shrink-0 font-bold tabular-nums text-on-surface">
                    {formatCurrency(item.lineTotal)}
                  </span>
                )}
              </li>
            ))}

            {order.total !== undefined && (
              <li className="mt-2 space-y-1.5 border-t border-surface-variant/20 pt-3 tabular-nums">
                {order.subtotal !== undefined &&
                  order.discount !== undefined &&
                  order.discount > 0 && (
                    <div className="flex items-center justify-between text-xs text-on-surface-variant">
                      <span>Subtotal</span>
                      <span className="font-semibold text-on-surface">
                        {formatCurrency(order.subtotal)}
                      </span>
                    </div>
                  )}
                {order.discount !== undefined && order.discount > 0 && (
                  <div className="flex items-center justify-between gap-2 text-xs text-primary">
                    <span className="truncate font-semibold">
                      Descuento{order.discountReason ? ` (${order.discountReason})` : ''}
                    </span>
                    <span className="shrink-0 font-bold">-{formatCurrency(order.discount)}</span>
                  </div>
                )}
                {order.deliveryFee !== undefined && order.deliveryFee > 0 && (
                  <div className="flex items-center justify-between text-xs text-on-surface-variant">
                    <span>Domicilio</span>
                    <span className="font-semibold text-on-surface">
                      {formatCurrency(order.deliveryFee)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-base font-black text-on-surface">
                  <span>Total</span>
                  <span>{formatCurrency(order.total)}</span>
                </div>
                {order.payments && (
                  <>
                    <div className="flex items-center justify-between text-xs text-on-surface-variant">
                      <span>Abonado</span>
                      <span className="font-semibold text-on-surface">
                        {formatCurrency(confirmedPaid)}
                      </span>
                    </div>
                    {isNotCancelled && (
                      <div className="flex items-center justify-between text-xs text-on-surface-variant">
                        <span>Saldo pendiente</span>
                        <span
                          className={`font-bold ${
                            balance > 0 ? 'text-primary' : 'text-on-surface-variant'
                          }`}
                        >
                          {formatCurrency(balance)}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </li>
            )}
          </ul>
        </section>

        {/* Pagos registrados */}
        {order.payments && (
          <section>
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-on-surface">
              <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" /> Pagos registrados
            </h3>
            {order.payments.length === 0 ? (
              <p className="rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-4 py-3 text-xs text-on-surface-variant">
                Aún no se han registrado pagos para este pedido.
              </p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm">
                {order.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-4 py-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-on-surface">
                        {PAYMENT_METHOD_LABELS[payment.method]}{' '}
                        <span className="text-xs font-normal text-on-surface-variant">
                          · {PAYMENT_STATUS_LABELS[payment.status]}
                        </span>
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {formatDateTime(payment.confirmedAt ?? payment.createdAt)}
                        {payment.confirmedBy && ` • ${payment.confirmedBy.name}`}
                      </p>
                      {payment.reference && (
                        <p className="text-xs text-on-surface-variant/80">
                          Ref: {payment.reference}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-bold tabular-nums text-on-surface">
                      {formatCurrency(payment.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Historial unificado de estados y auditoría */}
        <OrderDetailTimeline
          statusHistory={order.statusHistory}
          auditLogs={order.auditLogs ?? []}
        />
      </div>
    );
  };

  return (
    <>
      <SidePanel title={title} onClose={onClose}>
        {renderBody()}
      </SidePanel>

      {order && isEditing && (
        <EditOrderDialog
          order={order}
          onClose={() => setIsEditing(false)}
          onUpdated={() => void syncAfterMutation()}
        />
      )}

      {order && isCancelOpen && (
        <CancelOrderDialog
          orderNumber={order.orderNumber}
          status={order.status}
          requiresRefundConfirmation={confirmedPaid > 0}
          refundAmount={confirmedPaid}
          isCanceling={isCanceling}
          error={cancelError}
          onClose={() => {
            if (!isCanceling) {
              setIsCancelOpen(false);
              setCancelError(null);
            }
          }}
          onConfirm={(reason, refundConfirmed) => void handleConfirmCancel(reason, refundConfirmed)}
        />
      )}

      {order && isPaymentOpen && (
        <RecordPaymentDialog
          orderNumber={order.orderNumber}
          customerLabel={customerLabel}
          customerPhone={order.customerPhone}
          total={order.total ?? 0}
          paidAmount={confirmedPaid}
          isSubmitting={isPaying}
          error={paymentError}
          onClose={() => {
            if (!isPaying) {
              setIsPaymentOpen(false);
              setPaymentError(null);
            }
          }}
          onConfirm={(payments) => void handleConfirmPayment(payments)}
        />
      )}

      {order && isDeliverOpen && (
        <ConfirmDialog
          title="Confirmar entrega"
          description={
            <>
              ¿Confirmas que el pedido{' '}
              <strong className="font-bold text-on-surface">{formatOrderNumber(order)}</strong> de{' '}
              <strong className="font-bold text-on-surface">{customerLabel}</strong> ya fue
              entregado?
            </>
          }
          confirmLabel="Marcar como entregado"
          variant="primary"
          isConfirming={isDelivering}
          error={deliverError}
          onConfirm={() => void handleConfirmDeliver()}
          onClose={() => {
            if (!isDelivering) {
              setIsDeliverOpen(false);
              setDeliverError(null);
            }
          }}
        />
      )}
    </>
  );
}
