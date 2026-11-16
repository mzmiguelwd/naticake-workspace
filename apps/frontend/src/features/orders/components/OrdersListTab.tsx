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
    <div className="flex flex-col h-full bg-gray-50">
      {isOffline && (
        <div className="bg-yellow-100 border-b border-yellow-200 text-yellow-800 text-sm py-2 text-center font-medium sticky top-0 z-20">
          Sin conexión. Mostrando datos guardados.
        </div>
      )}

      <OrderFilters
        filters={filters}
        onChange={updateFilters}
        isLoading={isLoading && !isOffline}
      />

      <div className="flex-1 p-4 overflow-y-auto">
        {error && !isOffline ? (
          <div className="flex flex-col items-center justify-center h-40 gap-3 text-center">
            <p className="text-gray-600 font-medium">Ocurrió un error al cargar los pedidos.</p>
            <p className="text-sm text-gray-500">{error.message}</p>
            <button
              onClick={refresh}
              className="mt-2 bg-primary text-white px-5 py-2 rounded-lg font-medium active:scale-95 transition-transform"
            >
              Reintentar
            </button>
          </div>
        ) : isLoading && !data ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 bg-gray-200 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : data?.data.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-4 text-center">
            <svg
              className="w-12 h-12 text-gray-300"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
            <div>
              <p className="text-gray-900 font-medium">No hay pedidos</p>
              <p className="text-sm text-gray-500">No se encontraron pedidos con estos filtros.</p>
            </div>
            {(filters.status?.length || filters.search || filters.deliveryMethod) && (
              <button
                onClick={handleClearFilters}
                className="text-primary text-sm font-medium border border-primary px-4 py-2 rounded-lg"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {data?.data.map((order) => (
              <OrderCard key={order.id} order={order} onClick={() => onOrderClick(order.id)} />
            ))}

            {/* Paginación simple (Anterior / Siguiente) */}
            {data && data.pagination.totalPages > 1 && (
              <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200">
                <button
                  disabled={data.pagination.page <= 1 || isLoading}
                  onClick={() => updateFilters({ page: data.pagination.page - 1 })}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50"
                >
                  Anterior
                </button>
                <span className="text-sm text-gray-500">
                  Página {data.pagination.page} de {data.pagination.totalPages}
                </span>
                <button
                  disabled={data.pagination.page >= data.pagination.totalPages || isLoading}
                  onClick={() => updateFilters({ page: data.pagination.page + 1 })}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50"
                >
                  Siguiente
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
