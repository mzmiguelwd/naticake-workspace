import { useDebounce } from '../../../hooks/useDebounce';
import { useState, useEffect } from 'react';
import type { OrderStatus, DeliveryMethod, OrderFilters as IOrderFilters } from '../orders.types';

interface OrderFiltersProps {
  filters: IOrderFilters;
  onChange: (newFilters: Partial<IOrderFilters>) => void;
  isLoading: boolean;
}

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'PENDING_PAYMENT', label: 'Pendiente pago' },
  { value: 'PAID', label: 'Pagado' },
  { value: 'IN_PREPARATION', label: 'En preparación' },
  { value: 'READY', label: 'Listo' },
  { value: 'DELIVERED', label: 'Entregado' },
];

export function OrderFilters({ filters, onChange, isLoading }: Readonly<OrderFiltersProps>) {
  // Local state for immediate typing feedback, synced to parent via debounce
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
    <div className="flex flex-col gap-4 bg-white p-4 shadow-sm border-b border-gray-100 z-10 sticky top-0">
      <div className="relative">
        <input
          type="search"
          placeholder="Buscar nro de pedido o teléfono..."
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          disabled={isLoading}
          maxLength={32}
          className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all disabled:opacity-50"
        />
        <svg
          className="w-5 h-5 text-gray-400 absolute left-3 top-2.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Estados
        </span>
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const isSelected = filters.status?.includes(opt.value);
            return (
              <button
                key={opt.value}
                onClick={() => toggleStatus(opt.value)}
                disabled={isLoading}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                  isSelected
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                } disabled:opacity-50`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => toggleDelivery('DELIVERY')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
            filters.deliveryMethod === 'DELIVERY'
              ? 'bg-blue-50 text-blue-700 border-blue-200'
              : 'bg-white text-gray-600 border-gray-200'
          }`}
        >
          Envíos
        </button>
        <button
          onClick={() => toggleDelivery('PICKUP')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
            filters.deliveryMethod === 'PICKUP'
              ? 'bg-orange-50 text-orange-700 border-orange-200'
              : 'bg-white text-gray-600 border-gray-200'
          }`}
        >
          Recogida
        </button>
      </div>
    </div>
  );
}
