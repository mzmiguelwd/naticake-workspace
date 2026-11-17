import { PackageSearch } from 'lucide-react';
import { useOrders } from '../orders.hooks';
import { OrderCard } from './OrderCard';
import { OrderFilters } from './OrderFilters';

interface OrdersListTabProps {
  onOrderClick: (id: string) => void;
}

export function OrdersListTab({ onOrderClick }: Readonly<OrdersListTabProps>) {
  const { data, isLoading, error, isOffline, filters, updateFilters, refresh } = useOrders();

  const handleClearFilters = () => {
    updateFilters({ status: undefined, search: '', deliveryMethod: undefined, page: 1 });
  };

  return (
    <div className="flex flex-col h-full">
      {isOffline && (
        <div className="bg-amber-100 border-b border-amber-200 text-amber-900 text-xs py-2 text-center font-bold sticky top-0 z-20 shadow-sm">
          Sin conexión. Mostrando datos guardados.
        </div>
      )}

      <OrderFilters
        filters={filters}
        onChange={updateFilters}
        isLoading={isLoading && !isOffline}
      />

      <div className="flex-1 p-4 overflow-y-auto space-y-3 pb-24">
        {error && !isOffline ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3 text-center bg-surface-container-lowest rounded-2xl border border-error/20 p-6">
            <p className="text-error font-bold">Error al cargar</p>
            <p className="text-xs text-on-surface-variant">{error.message}</p>
            <button
              onClick={refresh}
              className="mt-2 bg-primary text-on-primary px-4 py-2 rounded-xl font-bold text-sm shadow-sm active:scale-95 transition-all"
            >
              Reintentar
            </button>
          </div>
        ) : isLoading && !data ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 bg-surface-variant/20 rounded-2xl animate-pulse border border-surface-variant/10"
              />
            ))}
          </div>
        ) : data?.data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
            <PackageSearch className="w-12 h-12 text-surface-variant/60" />
            <div>
              <p className="text-on-surface font-bold">No hay pedidos</p>
              <p className="text-xs text-on-surface-variant mt-1">Intenta con otros filtros.</p>
            </div>
            {(filters.status?.length || filters.search || filters.deliveryMethod) && (
              <button
                onClick={handleClearFilters}
                className="mt-2 text-primary text-sm font-bold hover:underline"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            {data?.data.map((order) => (
              <OrderCard key={order.id} order={order} onClick={() => onOrderClick(order.id)} />
            ))}

            {data && data.pagination.totalPages > 1 && (
              <div className="flex justify-between items-center mt-6 pt-4 border-t border-surface-variant/20">
                <button
                  disabled={data.pagination.page <= 1 || isLoading}
                  onClick={() => updateFilters({ page: data.pagination.page - 1 })}
                  className="px-4 py-2 text-xs font-bold text-on-surface bg-surface-container border border-surface-variant/30 rounded-xl disabled:opacity-40 active:scale-95 transition-all"
                >
                  Anterior
                </button>
                <span className="text-xs font-semibold text-on-surface-variant">
                  Página {data.pagination.page} de {data.pagination.totalPages}
                </span>
                <button
                  disabled={data.pagination.page >= data.pagination.totalPages || isLoading}
                  onClick={() => updateFilters({ page: data.pagination.page + 1 })}
                  className="px-4 py-2 text-xs font-bold text-on-surface bg-surface-container border border-surface-variant/30 rounded-xl disabled:opacity-40 active:scale-95 transition-all"
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
