import { useEffect, useState } from 'react';
import { PackageSearch } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Pagination } from '../../../components/ui/Pagination';
import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { LoadingState } from '../../../components/ui/states/LoadingState';
import { useDebounce } from '../../../hooks/useDebounce';
import { useOrders } from '../orders.hooks';
import type { DeliveryMethod, OrderFilters as IOrderFilters, OrderStatus } from '../orders.types';
import { OrderCard } from './OrderCard';
import { OrderFilters, type OrderQuickView } from './OrderFilters';

interface OrdersListTabProps {
  onOrderClick: (id: string) => void;
}

function getTodayRange(): { scheduledFrom: string; scheduledTo: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  return {
    scheduledFrom: start.toISOString(),
    scheduledTo: end.toISOString(),
  };
}

function buildQuickViewFilters(view: OrderQuickView): Partial<IOrderFilters> {
  switch (view) {
    case 'today':
      return {
        ...getTodayRange(),
        status: ['PENDING', 'IN_PREPARATION', 'READY'],
        paymentStatus: undefined,
        page: 1,
      };
    case 'undelivered':
      return {
        scheduledFrom: undefined,
        scheduledTo: undefined,
        status: ['PENDING', 'IN_PREPARATION', 'READY'],
        paymentStatus: undefined,
        page: 1,
      };
    case 'unpaid':
      return {
        scheduledFrom: undefined,
        scheduledTo: undefined,
        status: ['PENDING', 'IN_PREPARATION', 'READY', 'DELIVERED'],
        paymentStatus: ['UNPAID', 'PARTIALLY_PAID'],
        page: 1,
      };
    case 'all':
      return {
        scheduledFrom: undefined,
        scheduledTo: undefined,
        status: undefined,
        paymentStatus: undefined,
        page: 1,
      };
  }
}

export function OrdersListTab({ onOrderClick }: Readonly<OrdersListTabProps>) {
  const { data, isLoading, error, isOffline, filters, updateFilters, refresh } = useOrders();
  const [quickView, setQuickView] = useState<OrderQuickView>('all');
  const [searchValue, setSearchValue] = useState(filters.search ?? '');
  const debouncedSearch = useDebounce(searchValue.trim(), 300);

  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? '')) {
      updateFilters({ search: debouncedSearch || undefined, page: 1 });
    }
  }, [debouncedSearch, filters.search, updateFilters]);

  const handleQuickViewChange = (next: OrderQuickView) => {
    setQuickView(next);
    updateFilters(buildQuickViewFilters(next));
  };

  const handleStatusSelect = (status: OrderStatus | undefined) => {
    if (quickView !== 'all') setQuickView('all');
    updateFilters({
      status: status ? [status] : undefined,
      scheduledFrom: undefined,
      scheduledTo: undefined,
      paymentStatus: undefined,
      page: 1,
    });
  };

  const handleDeliveryChange = (deliveryMethod: DeliveryMethod | undefined) => {
    updateFilters({ deliveryMethod, page: 1 });
  };

  const handleClearFilters = () => {
    setQuickView('all');
    setSearchValue('');
    updateFilters({
      status: undefined,
      paymentStatus: undefined,
      scheduledFrom: undefined,
      scheduledTo: undefined,
      search: undefined,
      deliveryMethod: undefined,
      page: 1,
    });
  };

  const hasActiveFilters = Boolean(
    quickView !== 'all' ||
    filters.status?.length ||
    filters.paymentStatus?.length ||
    searchValue.trim() ||
    filters.deliveryMethod,
  );

  return (
    <div className="flex flex-col">
      {isOffline && (
        <output className="mb-4 block rounded-xl border border-amber-200 bg-amber-100 py-2 text-center text-xs font-bold text-amber-900">
          Sin conexión. Mostrando datos guardados.
        </output>
      )}

      <OrderFilters
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        filters={filters}
        quickView={quickView}
        onQuickViewChange={handleQuickViewChange}
        onStatusSelect={handleStatusSelect}
        onDeliveryChange={handleDeliveryChange}
        isLoading={isLoading && !isOffline}
      />

      <div className="flex flex-col gap-3">
        {error && !isOffline && (
          <ErrorState message={error.message} onRetry={() => void refresh()} />
        )}

        {!error && isLoading && !data && <LoadingState rows={4} />}

        {!error && !isLoading && data?.data.length === 0 && (
          <EmptyState
            icon={PackageSearch}
            title={
              hasActiveFilters
                ? 'No se encontraron pedidos con los filtros aplicados.'
                : 'Aún no hay pedidos registrados'
            }
            description={
              hasActiveFilters
                ? 'Prueba ajustando la búsqueda, el estado o el tipo de entrega.'
                : 'Los pedidos registrados en caja aparecerán aquí.'
            }
            action={
              hasActiveFilters && (
                <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                  Limpiar filtros
                </Button>
              )
            }
          />
        )}

        {!error && data && data.data.length > 0 && (
          <>
            {data.data.map((order) => (
              <OrderCard key={order.id} order={order} onClick={() => onOrderClick(order.id)} />
            ))}

            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onChange={(page) => updateFilters({ page })}
            />
          </>
        )}
      </div>
    </div>
  );
}
