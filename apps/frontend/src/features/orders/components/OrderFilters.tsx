import { Filter, Truck } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';
import type { DeliveryMethod, OrderFilters as IOrderFilters, OrderStatus } from '../orders.types';

export type OrderQuickView = 'all' | 'to_collect' | 'to_deliver' | 'paid' | 'delivered';

const QUICK_VIEW_OPTIONS: { value: OrderQuickView; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'to_collect', label: 'Por cobrar' },
  { value: 'to_deliver', label: 'Por entregar' },
  { value: 'paid', label: 'Pagados' },
  { value: 'delivered', label: 'Entregados' },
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

function toOrderStatus(value: string): OrderStatus | undefined {
  return STATUS_OPTIONS.find((option) => option.value === value)?.value;
}

function toDeliveryMethod(value: string): DeliveryMethod | undefined {
  return DELIVERY_OPTIONS.find((option) => option.value === value)?.value;
}

interface OrderFiltersProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  filters: IOrderFilters;
  quickView: OrderQuickView;
  onQuickViewChange: (view: OrderQuickView) => void;
  onStatusSelect: (status: OrderStatus | undefined) => void;
  onDeliveryChange: (deliveryMethod: DeliveryMethod | undefined) => void;
  isLoading: boolean;
}

export function OrderFilters({
  searchValue,
  onSearchChange,
  filters,
  quickView,
  onQuickViewChange,
  onStatusSelect,
  onDeliveryChange,
  isLoading,
}: Readonly<OrderFiltersProps>) {
  const singleStatus = filters.status?.length === 1 ? filters.status[0] : '';

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={searchValue}
          onChange={onSearchChange}
          placeholder="Buscar por #pedido o teléfono…"
          ariaLabel="Buscar pedidos"
        />

        <div className="flex flex-col gap-3 sm:flex-row">
          <FilterSelect
            icon={Filter}
            value={singleStatus}
            onChange={(value) => onStatusSelect(toOrderStatus(value))}
            options={STATUS_OPTIONS}
            placeholder="Todos los estados"
            ariaLabel="Filtrar por estado"
            className="sm:w-44"
          />

          <FilterSelect
            icon={Truck}
            value={filters.deliveryMethod ?? ''}
            onChange={(value) => onDeliveryChange(toDeliveryMethod(value))}
            options={DELIVERY_OPTIONS}
            placeholder="Cualquier entrega"
            ariaLabel="Filtrar por tipo de entrega"
            className="sm:w-44"
          />
        </div>
      </div>

      <FilterPills
        options={QUICK_VIEW_OPTIONS}
        value={quickView}
        onChange={onQuickViewChange}
        ariaLabel="Vistas rápidas de pedidos"
      />

      {isLoading && (
        <span className="sr-only" aria-live="polite">
          Actualizando lista de pedidos…
        </span>
      )}
    </div>
  );
}
