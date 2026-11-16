import { useEffect, useRef } from 'react';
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
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, []);

  const handleClose = () => {
    dialogRef.current?.close();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleClose}
      className="backdrop:bg-black/50 p-0 rounded-t-xl sm:rounded-xl shadow-xl w-full max-w-lg m-auto mt-auto sm:my-auto bg-white overflow-hidden max-h-[90vh] flex flex-col"
    >
      {/* Header */}
      <div className="bg-primary text-white p-4 flex justify-between items-center shrink-0">
        <h2 className="text-lg font-bold">
          {order ? `Pedido #${order.orderNumber}` : 'Detalle del pedido'}
        </h2>
        <button
          onClick={handleClose}
          className="p-1 hover:bg-white/10 rounded-full transition-colors"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <div className="p-4 overflow-y-auto flex-1">
        {isLoading ? (
          <div className="flex flex-col gap-4 animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-1/3" />
            <div className="h-32 bg-gray-100 rounded" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
          </div>
        ) : error ? (
          <div className="text-center py-8 text-red-600">
            <p className="font-medium">Ocurrió un error</p>
            <p className="text-sm">{error.message}</p>
          </div>
        ) : !order ? (
          <div className="text-center py-8 text-gray-500">No se encontró el pedido.</div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Info Básica */}
            <section className="bg-gray-50 p-3 rounded-lg text-sm flex justify-between items-center">
              <div>
                <p className="text-gray-500">Cliente</p>
                <p className="font-semibold text-gray-900">
                  {order.customerName || order.customerPhone}
                </p>
              </div>
              <div className="text-right">
                <p className="text-gray-500">Modalidad</p>
                <p className="font-semibold text-gray-900">
                  {order.deliveryMethod === 'PICKUP' ? 'Recoge' : 'Envío'}
                </p>
              </div>
            </section>

            {/* Ítems */}
            <section>
              <h3 className="font-bold text-gray-900 mb-2 border-b pb-1">Productos</h3>
              <ul className="flex flex-col gap-2 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between items-start">
                    <span className="flex gap-2">
                      <span className="font-bold text-gray-700">{item.quantity}x</span>
                      <span>{item.name}</span>
                    </span>
                    {item.lineTotal !== undefined && (
                      <span className="font-medium text-gray-900">
                        ${item.lineTotal.toLocaleString('es-CO')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {order.total !== undefined && (
                <div className="mt-4 pt-3 border-t flex justify-between items-center text-base font-bold text-[#98443e]">
                  <span>Total</span>
                  <span>${order.total.toLocaleString('es-CO')}</span>
                </div>
              )}
            </section>

            {/* Pagos (Requiere permisos financieros) */}
            {order.payments && order.payments.length > 0 && (
              <section>
                <h3 className="font-bold text-gray-900 mb-2 border-b pb-1">Pagos</h3>
                <ul className="flex flex-col gap-2 text-sm text-gray-600">
                  {order.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex justify-between items-center bg-gray-50 p-2 rounded"
                    >
                      <span>
                        {payment.method} ({payment.status})
                      </span>
                      <span className="font-semibold">
                        ${payment.amount.toLocaleString('es-CO')}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Historial de Estados */}
            <section>
              <h3 className="font-bold text-gray-900 mb-2 border-b pb-1">Historial</h3>
              <div className="flex flex-col gap-3 border-l-2 border-gray-200 ml-2 pl-3 pb-2 text-sm">
                {order.statusHistory.map((history) => (
                  <div key={history.id} className="relative">
                    <div className="absolute -left-[19px] top-1 w-3 h-3 bg-[#98443e] rounded-full ring-4 ring-white" />
                    <p className="font-semibold text-gray-900">{STATUS_LABELS[history.toStatus]}</p>
                    <p className="text-gray-500 text-xs">
                      {new Date(history.createdAt).toLocaleString('es-CO')}
                      {history.changedBy && ` · ${history.changedBy.name}`}
                    </p>
                    {history.reason && (
                      <p className="text-gray-600 mt-1 italic text-xs bg-gray-50 p-1.5 rounded">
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
