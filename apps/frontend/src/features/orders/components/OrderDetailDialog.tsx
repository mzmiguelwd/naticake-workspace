import { Ban, CreditCard, Layers, MapPin, Package, Pencil, User } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { LoadingState } from '../../../components/ui/states/LoadingState';
import { formatCurrency } from '../../../utils/currency';
import { useOrderDetail } from '../orders.hooks';
import type { OrderDetail, PaymentMethod, PaymentStatus } from '../orders.types';
import { formatOrderNumber } from '../orders.utils';
import { OrderBulkBadge, OrderPaymentBadge, OrderStatusBadge } from './OrderBadges';
import { OrderDetailTimeline } from './OrderDetailTimeline';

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

interface OrderDetailHeaderBarProps {
  order: OrderDetail;
  allowEditDelivered: boolean;
  onEdit?: (order: OrderDetail) => void;
  onCancel?: (order: OrderDetail) => void;
}

function OrderDetailHeaderBar({
  order,
  allowEditDelivered,
  onEdit,
  onCancel,
}: Readonly<OrderDetailHeaderBarProps>) {
  const isNotCancelled = order.status !== 'CANCELLED';
  const canEditStatus = allowEditDelivered || order.status !== 'DELIVERED';
  const isEditable = onEdit !== undefined && isNotCancelled && canEditStatus;
  const isCancellable = onCancel !== undefined && isNotCancelled;

  return (
    <div className="-mt-2 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {order.isBulkEntry && <OrderBulkBadge />}
        <OrderStatusBadge status={order.status} />
        {isNotCancelled && <OrderPaymentBadge paymentStatus={order.paymentStatus} />}
      </div>

      {(isEditable || isCancellable) && (
        <div className="flex flex-wrap items-center gap-2">
          {isEditable && (
            <Button size="sm" variant="soft" icon={Pencil} onClick={() => onEdit(order)}>
              Editar pedido
            </Button>
          )}
          {isCancellable && (
            <Button size="sm" variant="dangerGhost" icon={Ban} onClick={() => onCancel(order)}>
              Anular
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

interface OrderDetailDialogProps {
  orderId: string;
  onClose: () => void;
  onEdit?: (order: OrderDetail) => void;
  onCancel?: (order: OrderDetail) => void;
  allowEditDelivered?: boolean;
}

export function OrderDetailDialog({
  orderId,
  onClose,
  onEdit,
  onCancel,
  allowEditDelivered = false,
}: Readonly<OrderDetailDialogProps>) {
  const { order, isLoading, error, refresh } = useOrderDetail(orderId);

  const title = order ? `Pedido ${formatOrderNumber(order)}` : 'Detalle del pedido';

  const renderBody = () => {
    if (isLoading) return <LoadingState rows={3} />;

    if (error) {
      return <ErrorState message={error.message} onRetry={() => void refresh()} />;
    }

    if (!order) {
      return <EmptyState title="No se encontró el pedido" />;
    }

    const confirmedPaid =
      order.payments
        ?.filter((p) => p.status === 'CONFIRMED')
        .reduce((sum, p) => sum + p.amount, 0) ?? 0;
    const balance =
      order.total !== undefined
        ? Math.max(0, Math.round((order.total - confirmedPaid) * 100) / 100)
        : 0;

    return (
      <div className="flex flex-col gap-6">
        <OrderDetailHeaderBar
          order={order}
          allowEditDelivered={allowEditDelivered}
          onEdit={onEdit}
          onCancel={onCancel}
        />

        {order.isBulkEntry && (
          <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900">
            <Layers className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
            <p>
              <strong>Venta registrada en bloque (modo manual).</strong> Suma a ingresos y productos
              vendidos, pero se excluye del ticket promedio y tiempos de cocina.
            </p>
          </div>
        )}

        {/* Resumen de cliente y entrega */}
        <section className="space-y-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest p-4 text-sm shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <User className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                  Cliente
                </p>
                <p className="mt-0.5 font-bold text-on-surface">
                  {order.customerName ??
                    (order.isBulkEntry ? 'Registro en bloque' : 'Cliente mostrador')}
                </p>
                {order.customerPhone && (
                  <p className="text-xs text-on-surface-variant">{order.customerPhone}</p>
                )}
              </div>
            </div>

            <div className="text-right">
              <p className="flex items-center justify-end gap-1 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Modalidad
              </p>
              <p className="mt-0.5 font-bold text-on-surface">
                {order.deliveryMethod === 'PICKUP' ? 'Recoge en tienda' : 'Envío a domicilio'}
              </p>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {new Date(order.scheduledFor).toLocaleString('es-CO')}
              </p>
            </div>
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
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
            <Package className="h-5 w-5 text-primary" aria-hidden="true" /> Productos
          </h3>
          <ul className="flex flex-col gap-3 rounded-xl border border-surface-variant/20 bg-surface-container-lowest p-4 text-sm">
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
                      <span className="font-bold text-tertiary">
                        {formatCurrency(confirmedPaid)}
                      </span>
                    </div>
                    {order.status !== 'CANCELLED' && (
                      <div className="flex items-center justify-between text-xs text-on-surface-variant">
                        <span>Saldo pendiente</span>
                        <span
                          className={`font-bold ${
                            balance > 0 ? 'text-warning' : 'text-on-surface-variant'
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
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
              <CreditCard className="h-5 w-5 text-primary" aria-hidden="true" /> Pagos registrados
            </h3>
            {order.payments.length === 0 ? (
              <p className="rounded-xl border border-surface-variant/20 bg-surface-container-lowest px-4 py-3 text-xs text-on-surface-variant">
                Aún no se han registrado pagos para este pedido.
              </p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm">
                {order.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-surface-variant/20 bg-surface-container-lowest px-4 py-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-on-surface">
                        {PAYMENT_METHOD_LABELS[payment.method]}{' '}
                        <span className="text-xs font-normal text-on-surface-variant">
                          · {PAYMENT_STATUS_LABELS[payment.status]}
                        </span>
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {new Date(payment.confirmedAt ?? payment.createdAt).toLocaleString('es-CO')}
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
    <Dialog title={title} size="lg" onClose={onClose}>
      {renderBody()}
    </Dialog>
  );
}
