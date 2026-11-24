import { Clock, CreditCard, History, MapPin, Package, Pencil, User } from 'lucide-react';

import { AppDialog } from '../../../components/ui/AppDialog';
import { formatCurrency } from '../../../utils/currency';
import { ORDER_STATUS_LABELS } from '../orders.constants';
import { useOrderDetail } from '../orders.hooks';
import type {
  OrderAuditAction,
  OrderAuditLog,
  OrderDetail,
  OrderStatusChange,
  PaymentMethod,
  PaymentStatus,
} from '../orders.types';
import { formatOrderNumber } from '../orders.utils';
import { OrderPaymentBadge, OrderStatusBadge } from './OrderBadges';

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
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

const AUDIT_ACTION_LABELS: Record<OrderAuditAction, string> = {
  DETAILS_UPDATED: 'Datos del pedido editados',
  ITEMS_UPDATED: 'Productos o tarifa modificados',
  PAYMENT_VOIDED: 'Pago reversado',
};

const AUDIT_FIELD_LABELS: Record<string, string> = {
  customerPhone: 'Teléfono',
  deliveryMethod: 'Modalidad',
  deliveryAddress: 'Dirección',
  deliveryNotes: 'Notas',
  deliveryFee: 'Domicilio',
  scheduledFor: 'Fecha programada',
  eventId: 'Evento',
  items: 'Productos',
  total: 'Total',
};

type TimelineEntry =
  | { kind: 'status'; id: string; createdAt: string; data: OrderStatusChange }
  | { kind: 'audit'; id: string; createdAt: string; data: OrderAuditLog };

function buildTimeline(
  statusHistory: OrderStatusChange[],
  auditLogs: OrderAuditLog[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    ...statusHistory.map((item) => ({
      kind: 'status' as const,
      id: `status-${item.id}`,
      createdAt: item.createdAt,
      data: item,
    })),
    ...auditLogs.map((item) => ({
      kind: 'audit' as const,
      id: `audit-${item.id}`,
      createdAt: item.createdAt,
      data: item,
    })),
  ];

  return entries.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

function summarizeAuditChanges(changes: Record<string, { from: unknown; to: unknown }>): string[] {
  return Object.entries(changes).map(([key, diff]) => {
    const label = AUDIT_FIELD_LABELS[key] ?? key;

    if ((key === 'total' || key === 'deliveryFee') && typeof diff.to === 'number') {
      const fromText = typeof diff.from === 'number' ? formatCurrency(diff.from) : '—';
      return `${label}: ${fromText} → ${formatCurrency(diff.to)}`;
    }

    return `${label} actualizado`;
  });
}

interface OrderDetailDialogProps {
  orderId: string;
  onClose: () => void;
  onEdit?: (order: OrderDetail) => void;
}

export function OrderDetailDialog({ orderId, onClose, onEdit }: Readonly<OrderDetailDialogProps>) {
  const { order, isLoading, error } = useOrderDetail(orderId);

  const title = order ? `Pedido ${formatOrderNumber(order)}` : 'Detalle del pedido';

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="flex animate-pulse flex-col gap-6">
          <div className="h-16 rounded-xl bg-surface-variant/20" />
          <div className="h-32 rounded-xl bg-surface-variant/20" />
          <div className="h-24 rounded-xl bg-surface-variant/20" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-2xl border border-error/20 bg-error/5 py-10 text-center">
          <p className="font-bold text-error">Ocurrió un error</p>
          <p className="mt-1 text-sm text-error/80">{error.message}</p>
        </div>
      );
    }

    if (!order) {
      return (
        <div className="py-10 text-center text-on-surface-variant">No se encontró el pedido.</div>
      );
    }

    const confirmedPaid =
      order.payments
        ?.filter((p) => p.status === 'CONFIRMED')
        .reduce((sum, p) => sum + p.amount, 0) ?? 0;
    const balance =
      order.total !== undefined
        ? Math.max(0, Math.round((order.total - confirmedPaid) * 100) / 100)
        : 0;
    const isEditable =
      onEdit !== undefined && order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
    const timeline = buildTimeline(order.statusHistory, order.auditLogs ?? []);

    return (
      <div className="flex flex-col gap-6">
        {/* Status badges + optional edit trigger */}
        <div className="-mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            {order.status !== 'CANCELLED' && (
              <OrderPaymentBadge paymentStatus={order.paymentStatus} />
            )}
          </div>

          {isEditable && (
            <button
              type="button"
              onClick={() => onEdit(order)}
              className="flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-all hover:bg-primary/20 active:scale-95"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Editar pedido
            </button>
          )}
        </div>

        {/* Customer & delivery summary */}
        <section className="space-y-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest p-4 text-sm shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                  Cliente
                </p>
                <p className="mt-0.5 font-bold text-on-surface">
                  {order.customerName ?? 'Cliente mostrador'}
                </p>
                {order.customerPhone && (
                  <p className="text-xs text-on-surface-variant">{order.customerPhone}</p>
                )}
              </div>
            </div>

            <div className="text-right">
              <p className="flex items-center justify-end gap-1 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                <MapPin className="h-3.5 w-3.5" /> Modalidad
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

        {/* Order items & financial breakdown */}
        <section>
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
            <Package className="h-5 w-5 text-primary" /> Productos
          </h3>
          <ul className="flex flex-col gap-3 rounded-xl border border-surface-variant/20 bg-surface-container-lowest p-4 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-2">
                <span className="flex items-start gap-2.5">
                  <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                    {item.quantity}x
                  </span>
                  <span className="mt-0.5 font-medium text-on-surface">{item.name}</span>
                </span>
                {item.lineTotal !== undefined && (
                  <span className="mt-0.5 shrink-0 font-bold text-on-surface">
                    {formatCurrency(item.lineTotal)}
                  </span>
                )}
              </li>
            ))}

            {order.total !== undefined && (
              <li className="mt-2 space-y-1.5 border-t border-surface-variant/20 pt-3">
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
                      <span className="font-bold text-emerald-700">
                        {formatCurrency(confirmedPaid)}
                      </span>
                    </div>
                    {order.status !== 'CANCELLED' && (
                      <div className="flex items-center justify-between text-xs text-on-surface-variant">
                        <span>Saldo pendiente</span>
                        <span
                          className={`font-bold ${
                            balance > 0 ? 'text-amber-700' : 'text-on-surface-variant'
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

        {/* Recorded payments with audit details */}
        {order.payments && (
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
              <CreditCard className="h-5 w-5 text-primary" /> Pagos Registrados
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
                          - {PAYMENT_STATUS_LABELS[payment.status]}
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
                    <span className="shrink-0 font-bold text-on-surface">
                      {formatCurrency(payment.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Unified status & audit timeline */}
        <section>
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-on-surface">
            <History className="h-5 w-5 text-primary" /> Historial de Cambios
          </h3>
          <div className="relative ml-2.5 flex flex-col gap-4 border-l-2 border-surface-variant/30 pb-2 pl-4 text-sm">
            {timeline.map((entry, index) => {
              const isLatest = index === timeline.length - 1;
              const entryTitle =
                entry.kind === 'status'
                  ? ORDER_STATUS_LABELS[entry.data.toStatus]
                  : AUDIT_ACTION_LABELS[entry.data.action];
              const changedBy = entry.data.changedBy;
              const reason = entry.data.reason;
              const auditDetails =
                entry.kind === 'audit' ? summarizeAuditChanges(entry.data.changes) : [];

              return (
                <div key={entry.id} className="relative">
                  <div
                    className={`absolute -left-5.75 top-1 h-3 w-3 rounded-full ring-4 ring-surface ${
                      isLatest ? 'bg-primary' : 'bg-surface-variant/50'
                    }`}
                  />

                  <p className="font-bold text-on-surface">{entryTitle}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(entry.createdAt).toLocaleString('es-CO')}
                    {changedBy && ` • ${changedBy.name}`}
                  </div>

                  {auditDetails.length > 0 && (
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {auditDetails.map((detail) => (
                        <li
                          key={detail}
                          className="rounded-md bg-surface-variant/20 px-2 py-0.5 text-[11px] font-medium text-on-surface-variant"
                        >
                          {detail}
                        </li>
                      ))}
                    </ul>
                  )}

                  {reason && (
                    <p className="mt-2 rounded-lg border border-surface-variant/20 bg-surface-container-lowest p-2.5 text-xs italic text-on-surface-variant">
                      "{reason}"
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  };

  return (
    <AppDialog title={title} size="lg" onClose={onClose}>
      {renderBody()}
    </AppDialog>
  );
}
