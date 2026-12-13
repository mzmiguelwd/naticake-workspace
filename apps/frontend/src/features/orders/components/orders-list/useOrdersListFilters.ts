import { useEffect, useState } from 'react';

import { useDebounce } from '../../../../hooks/useDebounce';
import type { DeliveryMethod, OrderFilters, OrderStatus } from '../../orders.types';
import { type OrderQuickView, SEARCH_DEBOUNCE_MS } from './orders-list.constants';
import {
  buildDayDateRange,
  buildQuickViewFilters,
  CLEARED_FILTERS,
  hasActiveListFilters,
} from './orders-list.utils';

/** Search, date, status, delivery and quick view of the list, kept in sync with the API filters. */
export function useOrdersListFilters(
  filters: OrderFilters,
  updateFilters: (patch: Partial<OrderFilters>) => void,
) {
  const [quickView, setQuickView] = useState<OrderQuickView>('all');
  const [selectedDate, setSelectedDate] = useState('');
  const [searchValue, setSearchValue] = useState(filters.search ?? '');
  const debouncedSearch = useDebounce(searchValue.trim(), SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? '')) {
      updateFilters({ search: debouncedSearch || undefined, page: 1 });
    }
  }, [debouncedSearch, filters.search, updateFilters]);

  return {
    quickView,
    selectedDate,
    searchValue,
    setSearchValue,
    hasActiveFilters: hasActiveListFilters({
      quickView,
      selectedDate,
      search: searchValue,
      filters,
    }),
    changeQuickView: (next: OrderQuickView) => {
      setQuickView(next);
      updateFilters(buildQuickViewFilters(next));
    },
    changeDate: (date: string) => {
      setSelectedDate(date);
      updateFilters(
        date
          ? { ...buildDayDateRange(date), page: 1 }
          : { scheduledFrom: undefined, scheduledTo: undefined, page: 1 },
      );
    },
    selectStatus: (status: OrderStatus | undefined) => {
      // A single status replaces the quick view.
      setQuickView('all');
      updateFilters({ status: status ? [status] : undefined, paymentStatus: undefined, page: 1 });
    },
    changeDelivery: (deliveryMethod: DeliveryMethod | undefined) =>
      updateFilters({ deliveryMethod, page: 1 }),
    clear: () => {
      setQuickView('all');
      setSearchValue('');
      setSelectedDate('');
      updateFilters(CLEARED_FILTERS);
    },
  };
}
