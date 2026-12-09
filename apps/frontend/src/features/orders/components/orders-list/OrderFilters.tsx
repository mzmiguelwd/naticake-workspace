import { Calendar, ChevronDown, Filter, Truck, X } from 'lucide-react';

import { FilterPills } from '../../../../components/ui/FilterPills';
import { FilterSelect } from '../../../../components/ui/FilterSelect';
import { SearchInput } from '../../../../components/ui/SearchInput';
import { ORDER_STATUS_LABELS } from '../../orders.constants';
import type {
  DeliveryMethod,
  OrderFilters as IOrderFilters,
  OrderStatus,
} from '../../orders.types';
import {
  DELIVERY_FILTER_OPTIONS,
  ORDERS_LIST_MESSAGES,
  type OrderQuickView,
  QUICK_VIEW_OPTIONS,
} from './orders-list.constants';
import { formatSelectedDateLabel } from './orders-list.utils';

const F = ORDERS_LIST_MESSAGES.filters;

/** Same names as the status badges. */
const STATUS_OPTIONS = (Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((value) => ({
  value,
  label: ORDER_STATUS_LABELS[value],
}));

function toOrderStatus(value: string): OrderStatus | undefined {
  return STATUS_OPTIONS.find((option) => option.value === value)?.value;
}

function toDeliveryMethod(value: string): DeliveryMethod | undefined {
  return DELIVERY_FILTER_OPTIONS.find((option) => option.value === value)?.value;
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

/** Search, day, status, delivery method and quick views above the order list. */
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
          placeholder={F.searchPlaceholder}
          ariaLabel={F.searchLabel}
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
              {selectedDate ? formatSelectedDateLabel(selectedDate) : F.anyDate}
            </span>
          </div>

          <input
            type="date"
            aria-label={F.dateLabel}
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            onClick={(e) => {
              try {
                e.currentTarget.showPicker?.();
              } catch {
                // Browsers without showPicker open the native picker on their own.
              }
            }}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
          />

          {selectedDate ? (
            <button
              type="button"
              onClick={() => onDateChange('')}
              aria-label={F.clearDate}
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
          placeholder={F.allStatuses}
          ariaLabel={F.statusLabel}
          className="sm:w-48"
        />

        <FilterSelect
          icon={Truck}
          value={filters.deliveryMethod ?? ''}
          onChange={(value) => onDeliveryChange(toDeliveryMethod(value))}
          options={DELIVERY_FILTER_OPTIONS}
          placeholder={F.anyDelivery}
          ariaLabel={F.deliveryLabel}
          className="sm:w-48"
        />
      </div>

      <FilterPills
        options={QUICK_VIEW_OPTIONS}
        value={quickView}
        onChange={onQuickViewChange}
        ariaLabel={F.quickViewsLabel}
      />

      {isLoading && (
        <span className="sr-only" aria-live="polite">
          {F.updating}
        </span>
      )}
    </div>
  );
}
