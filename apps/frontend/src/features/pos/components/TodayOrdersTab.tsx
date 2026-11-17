import { useState, useMemo } from 'react';
import { ClipboardList, Search, Ban, Loader2 } from 'lucide-react';
import { formatCatalogPrice } from '../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../pos.constants';
import { CancelOrderDialog } from './CancelOrderDialog';
import { useOrders } from '../../orders/orders.hooks';
import { ordersApi } from '../../orders/orders.api';
import { toApiError } from '../../../lib/use-request';
import type { OrderListItem } from '../../orders/orders.types';

const EMPTY_ORDERS: OrderListItem[] = [];

export function TodayOrdersTab() {
  const [search, setSearch] = useState('');

  const [orderToCancel, setOrderToCancel] = useState<OrderListItem | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  // 1. Definimos el rango de "Hoy" para buscar los pedidos
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  // 2. Usamos tu hook real inyectando los filtros de fecha
  const { data, isLoading, refresh } = useOrders({
    scheduledFrom: todayStart.toISOString(),
    scheduledTo: todayEnd.toISOString(),
    page: 1, // Traemos la primera página de hoy
  });

  const orders = data?.data ?? EMPTY_ORDERS;

  // 3. Filtrar y ordenar en memoria (Activos primero)
  const filteredAndSortedOrders = useMemo(() => {
    const result = orders.filter((o) => {
      const matchSearch = search.replace(/\D/g, ''); // Limpiamos para buscar por número si es el caso
      return (
        o.orderNumber.toString().includes(matchSearch || search) ||
        (o.customerName && o.customerName.toLowerCase().includes(search.toLowerCase())) ||
        (o.customerPhone && o.customerPhone.includes(search))
      );
    });

    result.sort((a, b) => {
      const aIsActive = !['COMPLETED', 'CANCELLED'].includes(a.status);
      const bIsActive = !['COMPLETED', 'CANCELLED'].includes(b.status);

      if (aIsActive && !bIsActive) return -1;
      if (!aIsActive && bIsActive) return 1;
      // Si ambos son activos (o inactivos), ordenar por los más recientes
      return new Date(b.scheduledFor).getTime() - new Date(a.scheduledFor).getTime();
    });

    return result;
  }, [orders, search]);

  const handleCancelOrder = async (reason: string) => {
    if (!orderToCancel) return;
    setIsCanceling(true);
    setCancelError(null);
    try {
      // Llamamos a tu API real.
      // refundConfirmed: true asume que si el cliente ya había dado efectivo o transferencia,
      // el cajero está haciendo la devolución física en ese momento para cuadrar caja.
      await ordersApi.cancel(orderToCancel.id, {
        reason,
        refundConfirmed: true,
      });

      await refresh(); // Actualizamos la lista con el nuevo estado
      setOrderToCancel(null);
    } catch (error: unknown) {
      const apiError = toApiError(error, 'No se pudo cancelar el pedido.');
      setCancelError(apiError.message);
    } finally {
      setIsCanceling(false);
    }
  };

  const getStatusBadge = (status: OrderListItem['status']) => {
    const config: Record<string, { label: string; color: string }> = {
      PENDING_PAYMENT: {
        label: 'Pendiente',
        color: 'bg-amber-100 text-amber-800 border-amber-200',
      },
      PARTIALLY_PAID: { label: 'Abono', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      PAID: { label: 'Pagado', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
      DELIVERED: { label: 'Entregado', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
      COMPLETED: {
        label: 'Completado',
        color: 'bg-surface-variant text-on-surface-variant border-surface-variant/50',
      },
      CANCELLED: { label: 'Anulado', color: 'bg-error/10 text-error border-error/20' },
    };
    const { label, color } = config[status] || config.PENDING_PAYMENT;
    return (
      <span
        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wider ${color}`}
      >
        {label}
      </span>
    );
  };

  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-left-2 duration-300 pb-24">
      {/* Buscador */}
      <div className="px-4 py-2">
        <div className="relative flex items-center bg-surface-container-lowest rounded-2xl border border-surface-variant/30 shadow-sm transition-all focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
          <Search className="text-on-surface-variant/70 ml-3.5 w-5 h-5 absolute" />
          <input
            className="w-full bg-transparent py-3 pl-11 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
            placeholder="Buscar por # de pedido o cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredAndSortedOrders.length === 0 ? (
        <div className="mx-4 mt-4 flex flex-col items-center gap-3 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest px-6 py-12 text-center">
          <ClipboardList className="h-10 w-10 text-on-surface-variant/40" />
          <div>
            <p className="font-bold text-on-surface">No hay pedidos hoy</p>
            <p className="text-xs text-on-surface-variant mt-1">
              Los pedidos registrados en el turno actual aparecerán aquí.
            </p>
          </div>
        </div>
      ) : (
        <div className="px-4 mt-4 space-y-3">
          {filteredAndSortedOrders.map((order) => {
            const isCancellable = !['COMPLETED', 'CANCELLED', 'DELIVERED'].includes(order.status);

            return (
              <div
                key={order.id}
                className={`flex flex-col bg-surface-container-lowest border rounded-2xl p-4 shadow-sm transition-opacity ${isCancellable ? 'border-surface-variant/40' : 'border-surface-variant/20 opacity-70'}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-black text-on-surface">
                        #{order.orderNumber}
                      </span>
                      {getStatusBadge(order.status)}
                    </div>
                    <p className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">
                      {order.customerName || order.customerPhone || 'Cliente mostrador'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-primary">
                      {CURRENCY_SYMBOL}
                      {formatCatalogPrice(order.total ?? 0)}
                    </p>
                    <p className="text-[10px] font-bold text-on-surface-variant mt-0.5">
                      {new Date(order.scheduledFor).toLocaleTimeString('es-CO', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>

                {isCancellable && (
                  <div className="border-t border-surface-variant/30 pt-3 mt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setOrderToCancel(order)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-error hover:bg-error/10 border border-transparent hover:border-error/20 transition-all active:scale-95"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      Anular pedido
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Cancelación usando tu componente previo */}
      <CancelOrderDialog
        isOpen={orderToCancel !== null}
        orderNumber={orderToCancel?.orderNumber ?? 0}
        isCanceling={isCanceling}
        error={cancelError}
        onClose={() => setOrderToCancel(null)}
        onConfirm={handleCancelOrder}
      />
    </div>
  );
}
