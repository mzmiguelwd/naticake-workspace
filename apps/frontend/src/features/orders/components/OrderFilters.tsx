import { Calendar, ChevronDown, Filter, Truck, X } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { FORM_CONTROL_CLASS } from '../../../components/ui/FormField';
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

function formatSelectedDateLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

interface OrderFiltersProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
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
  selectedDate,
  onDateChange,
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

        <div className="relative sm:w-48 sm:shrink-0">
          <Calendar
            className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
              selectedDate ? 'text-primary' : 'text-on-surface-variant/70'
            }`}
            aria-hidden="true"
          />

          <div
            className={`w-full rounded-2xl border bg-surface-container-lowest py-2.5 pl-9 pr-10 text-base shadow-sm transition-all lg:text-sm ${
              selectedDate
                ? 'border-primary/40 font-semibold text-on-surface'
                : 'border-surface-variant/30 text-on-surface'
            }`}
          >
            <span className="block truncate tabular-nums">
              {selectedDate ? formatSelectedDateLabel(selectedDate) : 'Cualquier fecha'}
            </span>
          </div>

          <input
            type="date"
            aria-label="Filtrar pedidos por día"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            onClick={(e) => {
              try {
                e.currentTarget.showPicker?.();
              } catch {
                // Fallback nativo en navegadores que no soportan showPicker
              }
            }}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
          />

          {selectedDate ? (
            <button
              type="button"
              onClick={() => onDateChange('')}
              aria-label="Quitar filtro de fecha"
              className="absolute right-2 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-on-surface-variant/70 transition-colors hover:bg-surface-container-high hover:text-on-surface active:scale-95"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant/70"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <FilterSelect
          icon={Filter}
          value={singleStatus}
          onChange={(value) => onStatusSelect(toOrderStatus(value))}
          options={STATUS_OPTIONS}
          placeholder="Todos los estados"
          ariaLabel="Filtrar por estado"
          className="sm:w-48"
        />

        <FilterSelect
          icon={Truck}
          value={filters.deliveryMethod ?? ''}
          onChange={(value) => onDeliveryChange(toDeliveryMethod(value))}
          options={DELIVERY_OPTIONS}
          placeholder="Cualquier entrega"
          ariaLabel="Filtrar por tipo de entrega"
          className="sm:w-48"
        />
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
