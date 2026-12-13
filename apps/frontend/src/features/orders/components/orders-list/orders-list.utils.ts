import { DISPLAY_LOCALE } from '../../orders.constants';
import type { OrderFilters, OrderStatus } from '../../orders.types';
import type { OrderQuickView } from './orders-list.constants';

const OPEN_OR_DELIVERED: OrderStatus[] = ['PENDING', 'IN_PREPARATION', 'READY', 'DELIVERED'];
const NOT_DELIVERED: OrderStatus[] = ['PENDING', 'IN_PREPARATION', 'READY'];

/** From local midnight to the last millisecond of a "YYYY-MM-DD" day, as ISO strings. */
export function buildDayDateRange(dateStr: string): { scheduledFrom: string; scheduledTo: string } {
  const [year, month, day] = dateStr.split('-').map(Number);
  return {
    scheduledFrom: new Date(year, month - 1, day, 0, 0, 0, 0).toISOString(),
    scheduledTo: new Date(year, month - 1, day, 23, 59, 59, 999).toISOString(),
  };
}

/** "9 dic 2026" for the date filter button. */
export function formatSelectedDateLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(DISPLAY_LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Status and payment filters behind each quick view; every view goes back to page 1. */
export function buildQuickViewFilters(view: OrderQuickView): Partial<OrderFilters> {
  switch (view) {
    case 'to_collect':
      return { status: OPEN_OR_DELIVERED, paymentStatus: ['UNPAID', 'PARTIALLY_PAID'], page: 1 };
    case 'to_deliver':
      return { status: NOT_DELIVERED, paymentStatus: undefined, page: 1 };
    case 'paid':
      return { status: OPEN_OR_DELIVERED, paymentStatus: ['PAID'], page: 1 };
    case 'delivered':
      return { status: ['DELIVERED'], paymentStatus: undefined, page: 1 };
    case 'all':
      return { status: undefined, paymentStatus: undefined, page: 1 };
  }
}

export const CLEARED_FILTERS: Partial<OrderFilters> = {
  status: undefined,
  paymentStatus: undefined,
  scheduledFrom: undefined,
  scheduledTo: undefined,
  search: undefined,
  deliveryMethod: undefined,
  page: 1,
};

export function hasActiveListFilters(params: {
  quickView: OrderQuickView;
  selectedDate: string;
  search: string;
  filters: OrderFilters;
}): boolean {
  const { filters } = params;
  return Boolean(
    params.quickView !== 'all' ||
    params.selectedDate ||
    params.search.trim() ||
    filters.status?.length ||
    filters.paymentStatus?.length ||
    filters.deliveryMethod,
  );
}
