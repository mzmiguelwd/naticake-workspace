import { Search } from 'lucide-react';
import { useDebounce } from '../../../hooks/useDebounce';
import { useState, useEffect } from 'react';
import type { OrderStatus, DeliveryMethod, OrderFilters as IOrderFilters } from '../orders.types';

interface OrderFiltersProps {
  filters: IOrderFilters;
  onChange: (newFilters: Partial<IOrderFilters>) => void;
  isLoading: boolean;
}

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pendiente' },
  { value: 'IN_PREPARATION', label: 'En preparación' },
  { value: 'READY', label: 'Listo' },
  { value: 'DELIVERED', label: 'Entregado' },
  { value: 'CANCELLED', label: 'Cancelado' },
];

export function OrderFilters({ filters, onChange, isLoading }: Readonly<OrderFiltersProps>) {
  const [searchValue, setSearchValue] = useState(filters.search || '');
  const debouncedSearch = useDebounce(searchValue, 300);

  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      onChange({ search: debouncedSearch, page: 1 });
    }
  }, [debouncedSearch, filters.search, onChange]);

  const toggleStatus = (status: OrderStatus) => {
    const currentStatuses = filters.status || [];
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter((s) => s !== status)
      : [...currentStatuses, status];

    onChange({ status: newStatuses.length > 0 ? newStatuses : undefined, page: 1 });
  };

  const toggleDelivery = (method: DeliveryMethod) => {
    onChange({
      deliveryMethod: filters.deliveryMethod === method ? undefined : method,
      page: 1,
    });
  };

  return (
    <div className="flex flex-col gap-4 p-4 bg-surface-container-lowest border-b border-surface-variant/20 z-10 sticky top-0 shadow-sm">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/70" />
        <input
          type="search"
          placeholder="Buscar pedido o teléfono..."
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          disabled={isLoading}
          maxLength={32}
          className="w-full rounded-2xl border border-surface-variant/30 bg-surface-container py-2.5 pl-9 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/60 shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
        />
      </div>

      {/* Filtros Rapidos (Scroll Horizontal si no caben) */}
      <div className="flex flex-col gap-3">
        {/* Filtros de Estado */}
        <div className="flex overflow-x-auto gap-2 pb-1 no-scrollbar">
          {STATUS_OPTIONS.map((opt) => {
            const isSelected = filters.status?.includes(opt.value);
            return (
              <button
                key={opt.value}
                onClick={() => toggleStatus(opt.value)}
                disabled={isLoading}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                  isSelected
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : 'bg-surface text-on-surface-variant border-surface-variant/30 hover:bg-surface-variant/10'
                } disabled:opacity-50 active:scale-95`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Filtros de Envío */}
        <div className="flex gap-2">
          <button
            onClick={() => toggleDelivery('DELIVERY')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all active:scale-95 ${
              filters.deliveryMethod === 'DELIVERY'
                ? 'bg-primary/10 text-primary border-primary/30 shadow-sm'
                : 'bg-surface text-on-surface-variant border-surface-variant/30'
            }`}
          >
            Envíos
          </button>
          <button
            onClick={() => toggleDelivery('PICKUP')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all active:scale-95 ${
              filters.deliveryMethod === 'PICKUP'
                ? 'bg-tertiary/10 text-tertiary border-tertiary/30 shadow-sm'
                : 'bg-surface text-on-surface-variant border-surface-variant/30'
            }`}
          >
            Recogidas
          </button>
        </div>
      </div>
    </div>
  );
}
