import { useEffect, useRef } from 'react';
import { X, User, MapPin, Package, CreditCard, History, Clock } from 'lucide-react';
import { useOrderDetail } from '../orders.hooks';
import type { OrderStatus } from '../orders.types';

interface OrderDetailDialogProps {
  orderId: string;
  onClose: () => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Pendiente pago',
  PAID: 'Pagado',
  IN_PREPARATION: 'En preparación',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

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
      document.body.style.overflow = '';
    };
  }, []);

  const handleClose = () => {
    dialogRef.current?.close();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="m-auto w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-surface p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      {/* Header Fijo */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-surface-variant/20 bg-surface/95 backdrop-blur px-6 py-4">
        <h2 className="text-lg font-bold text-on-surface">
          {order ? `Pedido #${order.orderNumber}` : 'Detalle del pedido'}
        </h2>
        <button
          onClick={handleClose}
          className="rounded-full p-2 text-on-surface-variant hover:bg-surface-variant/20 transition-colors active:scale-95"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Contenido scrolleable */}
      <div className="px-6 py-5">
        {isLoading ? (
          <div className="flex flex-col gap-6 animate-pulse">
            <div className="h-16 bg-surface-variant/20 rounded-xl" />
            <div className="h-32 bg-surface-variant/20 rounded-xl" />
            <div className="h-24 bg-surface-variant/20 rounded-xl" />
          </div>
        ) : error ? (
          <div className="text-center py-10 bg-error/5 rounded-2xl border border-error/20">
            <p className="font-bold text-error">Ocurrió un error</p>
            <p className="text-sm text-error/80 mt-1">{error.message}</p>
          </div>
        ) : !order ? (
          <div className="text-center py-10 text-on-surface-variant">No se encontró el pedido.</div>
        ) : (
          <div className="flex flex-col gap-8">
            {/* Info Básica Actualizada */}
            <section className="bg-surface-container-lowest border border-surface-variant/30 p-4 rounded-xl text-sm flex justify-between items-center shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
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
                <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider flex items-center justify-end gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Modalidad
                </p>
                <p className="font-bold text-on-surface mt-0.5">
                  {order.deliveryMethod === 'PICKUP' ? 'Recoge en tienda' : 'Envío a domicilio'}
                </p>
              </div>
            </section>

            {/* Ítems */}
            <section>
              <h3 className="flex items-center gap-2 font-bold text-on-surface mb-3 text-base">
                <Package className="w-5 h-5 text-primary" /> Productos
              </h3>
              <ul className="flex flex-col gap-3 text-sm bg-surface-container-lowest border border-surface-variant/20 rounded-xl p-4">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between items-start">
                    <span className="flex gap-2.5 items-start">
                      <span className="font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md text-xs">
                        {item.quantity}x
                      </span>
                      <span className="font-medium text-on-surface mt-0.5">{item.name}</span>
                    </span>
                    {item.lineTotal !== undefined && (
                      <span className="font-bold text-on-surface mt-0.5">
                        ${item.lineTotal.toLocaleString('es-CO')}
                      </span>
                    )}
                  </li>
                ))}

                {order.total !== undefined && (
                  <li className="mt-2 pt-3 border-t border-surface-variant/20 flex justify-between items-center text-base font-black text-primary">
                    <span>Total a pagar</span>
                    <span>${order.total.toLocaleString('es-CO')}</span>
                  </li>
                )}
              </ul>
            </section>

            {/* Pagos */}
            {order.payments && order.payments.length > 0 && (
              <section>
                <h3 className="flex items-center gap-2 font-bold text-on-surface mb-3 text-base">
                  <CreditCard className="w-5 h-5 text-primary" /> Pagos Registrados
                </h3>
                <ul className="flex flex-col gap-2 text-sm">
                  {order.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex justify-between items-center bg-surface-container-lowest border border-surface-variant/20 px-4 py-3 rounded-xl"
                    >
                      <span className="font-medium text-on-surface flex flex-col">
                        {payment.method}
                        <span className="text-xs text-on-surface-variant">{payment.status}</span>
                      </span>
                      <span className="font-bold text-on-surface">
                        ${payment.amount.toLocaleString('es-CO')}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Historial de Estados */}
            <section>
              <h3 className="flex items-center gap-2 font-bold text-on-surface mb-4 text-base">
                <History className="w-5 h-5 text-primary" /> Historial de Cambios
              </h3>
              <div className="flex flex-col gap-4 border-l-2 border-surface-variant/30 ml-2.5 pl-4 pb-2 text-sm relative">
                {order.statusHistory.map((history, index) => (
                  <div key={history.id} className="relative">
                    {/* Bullet point en la línea de tiempo */}
                    <div
                      className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full ring-4 ring-surface ${index === 0 ? 'bg-primary' : 'bg-surface-variant/50'}`}
                    />

                    <p className="font-bold text-on-surface">{STATUS_LABELS[history.toStatus]}</p>
                    <div className="flex items-center gap-1.5 text-xs text-on-surface-variant mt-0.5 font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(history.createdAt).toLocaleString('es-CO')}
                      {history.changedBy && ` • ${history.changedBy.name}`}
                    </div>
                    {history.reason && (
                      <p className="text-on-surface-variant mt-2 italic text-xs bg-surface-container-lowest border border-surface-variant/20 p-2.5 rounded-lg">
                        "{history.reason}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </dialog>
  );
}
