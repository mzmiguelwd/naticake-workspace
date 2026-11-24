import { useEffect, useRef } from 'react';
import { Clock, CreditCard, History, MapPin, Package, User, X } from 'lucide-react';
import { ORDER_STATUS_LABELS } from '../orders.constants';
import { useOrderDetail } from '../orders.hooks';
import type { PaymentMethod, PaymentStatus } from '../orders.types';
import { formatCurrency } from '../../../utils/currency';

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

interface OrderDetailDialogProps {
  orderId: string;
  onClose: () => void;
}

export function OrderDetailDialog({ orderId, onClose }: Readonly<OrderDetailDialogProps>) {
  const { order, isLoading, error } = useOrderDetail(orderId);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    }

    return () => {
      if (dialog?.open) dialog.close();
      document.body.style.overflow = '';
    };
  }, []);

  const handleClose = () => {
    dialogRef.current?.close();
    onClose();
  };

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

    return (
      <div className="flex flex-col gap-8">
        {/* Customer & delivery summary */}
        <section className="flex items-center justify-between rounded-xl border border-surface-variant/30 bg-surface-container-lowest p-4 text-sm shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Cliente
              </p>
              <div className="mt-0.5">
                {order.customerName && (
                  <p className="font-bold text-on-surface">{order.customerName}</p>
                )}
                <p
                  className={
                    order.customerName
                      ? 'text-xs text-on-surface-variant'
                      : 'font-bold text-on-surface'
                  }
                >
                  {order.customerPhone}
                </p>
              </div>
            </div>
          </div>

          <div className="text-right">
            <p className="flex items-center justify-end gap-1 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              <MapPin className="h-3.5 w-3.5" /> Modalidad
            </p>
            <p className="mt-0.5 font-bold text-on-surface">
              {order.deliveryMethod === 'PICKUP' ? 'Recoge en tienda' : 'Envío a domicilio'}
            </p>
          </div>
        </section>

        {/* Order items */}
        <section>
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
            <Package className="h-5 w-5 text-primary" /> Productos
          </h3>
          <ul className="flex flex-col gap-3 rounded-xl border border-surface-variant/20 bg-surface-container-lowest p-4 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between">
                <span className="flex items-start gap-2.5">
                  <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                    {item.quantity}x
                  </span>
                  <span className="mt-0.5 font-medium text-on-surface">{item.name}</span>
                </span>
                {item.lineTotal !== undefined && (
                  <span className="mt-0.5 font-bold text-on-surface">
                    {formatCurrency(item.lineTotal)}
                  </span>
                )}
              </li>
            ))}

            {order.total !== undefined && (
              <li className="mt-2 flex items-center justify-between border-t border-surface-variant/20 pt-3 text-base font-black text-primary">
                <span>Total a pagar</span>
                <span>{formatCurrency(order.total)}</span>
              </li>
            )}
          </ul>
        </section>

        {/* Recorded payments */}
        {order.payments && order.payments.length > 0 && (
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
              <CreditCard className="h-5 w-5 text-primary" /> Pagos Registrados
            </h3>
            <ul className="flex flex-col gap-2 text-sm">
              {order.payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex items-center justify-between rounded-xl border border-surface-variant/20 bg-surface-container-lowest px-4 py-3"
                >
                  <span className="flex flex-col font-medium text-on-surface">
                    {PAYMENT_METHOD_LABELS[payment.method]}
                    <span className="text-xs text-on-surface-variant">
                      {PAYMENT_STATUS_LABELS[payment.status]}
                    </span>
                  </span>
                  <span className="font-bold text-on-surface">
                    {formatCurrency(payment.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Status history timeline */}
        <section>
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-on-surface">
            <History className="h-5 w-5 text-primary" /> Historial de Cambios
          </h3>
          <div className="relative ml-2.5 flex flex-col gap-4 border-l-2 border-surface-variant/30 pb-2 pl-4 text-sm">
            {order.statusHistory.map((history, index) => (
              <div key={history.id} className="relative">
                <div
                  className={`absolute -left-5.75 top-1 h-3 w-3 rounded-full ring-4 ring-surface ${
                    index === 0 ? 'bg-primary' : 'bg-surface-variant/50'
                  }`}
                />

                <p className="font-bold text-on-surface">{ORDER_STATUS_LABELS[history.toStatus]}</p>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(history.createdAt).toLocaleString('es-CO')}
                  {history.changedBy && ` • ${history.changedBy.name}`}
                </div>
                {history.reason && (
                  <p className="mt-2 rounded-lg border border-surface-variant/20 bg-surface-container-lowest p-2.5 text-xs italic text-on-surface-variant">
                    "{history.reason}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="m-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-surface p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-surface-variant/20 bg-surface/95 px-6 py-4 backdrop-blur">
        <h2 className="text-lg font-bold text-on-surface">
          {order ? `Pedido #${order.orderNumber}` : 'Detalle del pedido'}
        </h2>
        <button
          type="button"
          aria-label="Cerrar detalle del pedido"
          onClick={handleClose}
          className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-variant/20 active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-6 py-5">{renderBody()}</div>
    </dialog>
  );
}
