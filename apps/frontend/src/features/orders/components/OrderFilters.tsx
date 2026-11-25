import { useEffect, useState } from 'react';
import { Filter, Truck } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';
import { useDebounce } from '../../../hooks/useDebounce';
import type { DeliveryMethod, OrderFilters as IOrderFilters, OrderStatus } from '../orders.types';

export type OrderQuickView = 'all' | 'today' | 'undelivered' | 'unpaid';

const QUICK_VIEW_OPTIONS: { value: OrderQuickView; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'today', label: 'Para hoy' },
  { value: 'undelivered', label: 'Sin entregar' },
  { value: 'unpaid', label: 'Por cobrar' },
];

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'IN_PREPARATION', label: 'En preparación' },
  { value: 'READY', label: 'Listo' },
  { value: 'DELIVERED', label: 'Entregado' },
  { value: 'CANCELLED', label: 'Cancelado' },
];

const DELIVERY_OPTIONS: { value: DeliveryMethod; label: string }[] = [
  { value: 'DELIVERY', label: 'Domicilio' },
  { value: 'PICKUP', label: 'Recogida en tienda' },
];

interface OrderFiltersProps {
  filters: IOrderFilters;
  quickView: OrderQuickView;
  onQuickViewChange: (view: OrderQuickView) => void;
  onChange: (newFilters: Partial<IOrderFilters>) => void;
  isLoading: boolean;
}

export function OrderFilters({
  filters,
  quickView,
  onQuickViewChange,
  onChange,
  isLoading,
}: Readonly<OrderFiltersProps>) {
  const [searchValue, setSearchValue] = useState(filters.search ?? '');
  const debouncedSearch = useDebounce(searchValue, 300);

  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? '')) {
      onChange({ search: debouncedSearch || undefined, page: 1 });
    }
  }, [debouncedSearch, filters.search, onChange]);

  const singleStatus = filters.status?.length === 1 ? filters.status[0] : '';

  return (
    <div className="mb-5 flex flex-col gap-3">
      {/* Vistas rápidas */}
      <FilterPills
        options={QUICK_VIEW_OPTIONS}
        value={quickView}
        onChange={onQuickViewChange}
        ariaLabel="Vistas rápidas de pedidos"
      />

      {/* Buscador + filtros combinables */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <SearchInput
            value={searchValue}
            onChange={setSearchValue}
            placeholder="Buscar por #pedido o teléfono..."
            ariaLabel="Buscar pedidos"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <FilterSelect
            icon={Filter}
            value={singleStatus}
            onChange={(value) => {
              if (quickView !== 'all') onQuickViewChange('all');
              onChange({
                status: value ? [value as OrderStatus] : undefined,
                scheduledFrom: undefined,
                scheduledTo: undefined,
                paymentStatus: undefined,
                page: 1,
              });
            }}
            options={STATUS_OPTIONS}
            placeholder="Todos los estados"
            ariaLabel="Filtrar por estado"
            className="sm:w-44"
          />

          <FilterSelect
            icon={Truck}
            value={filters.deliveryMethod ?? ''}
            onChange={(value) =>
              onChange({
                deliveryMethod: (value || undefined) as DeliveryMethod | undefined,
                page: 1,
              })
            }
            options={DELIVERY_OPTIONS}
            placeholder="Cualquier entrega"
            ariaLabel="Filtrar por tipo de entrega"
            className="sm:w-44"
          />
        </div>
      </div>

      {isLoading && (
        <span className="sr-only" aria-live="polite">
          Actualizando lista de pedidos…
        </span>
      )}
    </div>
  );
}
