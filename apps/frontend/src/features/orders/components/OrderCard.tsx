import { useEffect, useState, type ReactNode } from 'react';
import { ChevronRight, Clock, Phone, User } from 'lucide-react';

import { formatCurrency } from '../../../utils/currency';
import type { OrderListItem } from '../orders.types';
import { formatOrderNumber, formatScheduled, isOverdueNotification } from '../orders.utils';
import { OrderBulkBadge, OrderPaymentBadge, OrderStatusBadge } from './OrderBadges';

const DELAY_CHECK_INTERVAL_MS = 60_000;

interface OrderCardProps {
  order: OrderListItem;
  onClick?: (id: string) => void;
  showFinancials?: boolean;
  /** Hides customer name and phone when already shown in the parent context (e.g., customer detail). */
  hideCustomer?: boolean;
  /** Optional override for the footer timestamp (defaults to scheduled time + delivery method). */
  timestampLabel?: string;
  /** Optional contextual actions rendered in the card footer (e.g., record payment, deliver). */
  actions?: ReactNode;
}

export function OrderCard({
  order,
  onClick,
  showFinancials = true,
  hideCustomer = false,
  timestampLabel,
  actions,
}: Readonly<OrderCardProps>) {
  const needsDelayWatch =
    order.status === 'READY' && !order.readyNotifiedAt && Boolean(order.readyAt);
  const [isDelayed, setIsDelayed] = useState(() => needsDelayWatch && isOverdueNotification(order));

  useEffect(() => {
    if (!needsDelayWatch) return;

    const checkDelay = () => setIsDelayed(isOverdueNotification(order));
    const intervalId = setInterval(checkDelay, DELAY_CHECK_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [needsDelayWatch, order]);

  const isCancelled = order.status === 'CANCELLED';
  const showDelayedBadge = needsDelayWatch && isDelayed;
  const scheduledLabel = formatScheduled(order.scheduledFor);

  const hasFinancials = showFinancials && order.total !== undefined;
  const total = order.total ?? 0;
  const paidAmount = order.paidAmount ?? 0;
  const balance = Math.max(0, Math.round((total - paidAmount) * 100) / 100);
  const showBalance = !isCancelled && balance > 0;

  const customerLabel =
    order.customerName ?? (order.isBulkEntry ? 'Registro en bloque' : 'Cliente mostrador');

  const cardStyle = isCancelled
    ? 'border-dashed border-surface-variant/40 bg-surface-container-low/60'
    : 'border-surface-variant/25 bg-surface-container-lowest shadow-sm transition-shadow hover:shadow';

  const bodyContent = (
    <div
      className={`flex w-full flex-col gap-3 transition-opacity ${isCancelled ? 'opacity-75' : ''}`}
    >
      {/* Fila 1: Número de pedido + indicador de detalle */}
      <header className="flex w-full items-center justify-between gap-2">
        <h3 className="font-display text-base font-black tracking-tight text-on-surface">
          {formatOrderNumber(order)}
        </h3>

        {onClick && (
          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-on-surface-variant transition-colors group-hover:text-on-surface">
            <span>Ver detalle</span>
            <ChevronRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        )}
      </header>

      {/* Fila 2: Badges en su propia línea */}
      <div className="flex flex-wrap items-center gap-1.5">
        {order.isBulkEntry && <OrderBulkBadge />}
        <OrderStatusBadge status={order.status} />
        {!isCancelled && <OrderPaymentBadge paymentStatus={order.paymentStatus} />}
        {showDelayedBadge && (
          <span className="animate-pulse rounded-full border border-error/20 bg-error/10 px-2 py-0.5 text-[10px] font-bold text-error">
            Sin notificar
          </span>
        )}
      </div>

      {/* Fila 3: Cliente, productos y fecha */}
      {/* Fila 3: Cliente, productos y fecha */}
      <div className="space-y-1.5">
        {!hideCustomer && (
          <div className="flex flex-col gap-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-on-surface">
              <User className="h-3.5 w-3.5 shrink-0 text-on-surface-variant" aria-hidden="true" />
              <span className="truncate">{customerLabel}</span>
            </span>
            {order.customerPhone && (
              <span className="inline-flex items-center gap-1.5 tabular-nums text-on-surface-variant">
                <Phone className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                <span>{order.customerPhone}</span>
              </span>
            )}
          </div>
        )}

        {order.items.length > 0 && (
          <p className="line-clamp-2 text-xs text-on-surface-variant">
            {order.items.map((item) => `${item.quantity}× ${item.name}`).join(' · ')}
          </p>
        )}

        <p className="flex items-center gap-1.5 text-[11px] font-medium text-on-surface-variant/85">
          <Clock className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
          <span>
            {timestampLabel ?? (
              <>
                {scheduledLabel} <span className="opacity-50">•</span>{' '}
                {order.deliveryMethod === 'PICKUP' ? 'Recoge' : 'Envío'}
              </>
            )}
          </span>
        </p>
      </div>

      {/* Fila 4: Resumen financiero escaneable */}
      {hasFinancials &&
        (showBalance ? (
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-surface-variant/20 bg-surface-container-low/60 px-3 py-2 tabular-nums">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Total
              </p>
              <p className="text-sm font-black text-on-surface">{formatCurrency(total)}</p>
            </div>

            {order.paidAmount !== undefined && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Abonado
                </p>
                <p className="text-sm font-semibold text-on-surface-variant">
                  {formatCurrency(paidAmount)}
                </p>
              </div>
            )}

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Saldo
              </p>
              <p className="text-sm font-bold text-primary">{formatCurrency(balance)}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-surface-variant/20 bg-surface-container-low/60 px-3 py-2 tabular-nums">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Total
            </span>
            <span
              className={`text-sm font-black ${
                isCancelled ? 'text-on-surface-variant line-through' : 'text-on-surface'
              }`}
            >
              {formatCurrency(total)}
            </span>
          </div>
        ))}
    </div>
  );

  return (
    <article className={`flex w-full flex-col rounded-2xl border ${cardStyle}`}>
      {onClick ? (
        <button
          type="button"
          onClick={() => onClick(order.id)}
          className="group flex w-full cursor-pointer p-4 text-left transition-transform active:scale-[0.99]"
        >
          {bodyContent}
        </button>
      ) : (
        <div className="p-4">{bodyContent}</div>
      )}

      {actions && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-surface-variant/20 px-4 py-3 *:w-full sm:*:w-auto">
          {actions}
        </div>
      )}
    </article>
  );
}
