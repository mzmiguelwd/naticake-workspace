import { ShoppingBag } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../../../components/ui/Button';
import { FilterPills } from '../../../../components/ui/FilterPills';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { Pagination } from '../../../../components/ui/Pagination';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ListSkeleton } from '../../../../components/ui/states/ListSkeleton';
import { can, useAuthStore } from '../../../auth/auth.store';
import type { useOrders } from '../../orders.hooks';
import type { OrderListItem } from '../../orders.types';
import { orderBalance, orderDetailActions } from '../../orders.utils';
import { OrderCard } from '../OrderCard';
import { OrderCardActions } from '../OrderCardActions';
import { OrderQuickActionDialogs } from '../OrderQuickActionDialogs';
import { useOrderQuickActions } from '../useOrderQuickActions';
import {
  historyFilterQuery,
  ORDER_HISTORY_MESSAGES as M,
  type OrderHistoryFilter,
} from './order-history.constants';

interface OrderHistorySectionProps<Key extends string> {
  title: string;
  /** h3 when the history sits under the page's own h2. */
  headingLevel?: 'h2' | 'h3';
  orders: ReturnType<typeof useOrders>;
  filters: OrderHistoryFilter<Key>[];
  allKey: Key;
  filterLabel: string;
  emptyHint: string;
  filteredHint: string;
  timestampOf: (order: OrderListItem) => string;
  /** Hide the customer on each card when the page is already about one customer. */
  hideCustomer?: boolean;
  onOpenOrder: (orderId: string) => void;
  onChanged: () => Promise<void>;
}

/** Orders of a customer or an event: filters, count, cards with collect and deliver, pages. */
export function OrderHistorySection<Key extends string>({
  title,
  headingLevel: Heading = 'h2',
  orders,
  filters,
  allKey,
  filterLabel,
  emptyHint,
  filteredHint,
  timestampOf,
  hideCustomer = false,
  onOpenOrder,
  onChanged,
}: Readonly<OrderHistorySectionProps<Key>>) {
  const auth = useAuthStore();
  const perms = {
    viewFinancials: can(auth, 'orders:view_financials'),
    confirmPayments: can(auth, 'payments:confirm'),
    deliver: can(auth, 'orders:deliver'),
    edit: false,
    cancel: false,
  };
  const [filter, setFilter] = useState<Key>(allKey);
  const quickActions = useOrderQuickActions(onChanged);

  const { data, isLoading, error, updateFilters, refresh } = orders;
  const list = data?.data ?? [];
  const pagination = data?.pagination;
  const isReady = !isLoading && !error;
  const isFiltered = filter !== allKey;

  const changeFilter = (next: Key) => {
    setFilter(next);
    updateFilters({ ...historyFilterQuery(filters, next), page: 1 });
  };

  const renderActions = (order: OrderListItem) => {
    const actions = orderDetailActions(order, orderBalance(order.total, order.paidAmount), perms);
    if (!actions.canPay && !actions.canDeliver) return undefined;
    return (
      <OrderCardActions
        order={order}
        actions={actions}
        onPay={quickActions.openPay}
        onDeliver={quickActions.openDeliver}
      />
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Heading className="text-base font-bold text-on-surface">{title}</Heading>
        <FilterPills
          options={filters}
          value={filter}
          onChange={changeFilter}
          ariaLabel={filterLabel}
        />
      </div>

      {isReady && (
        <p className="text-xs font-semibold tabular-nums text-on-surface-variant">
          {M.count(pagination?.total ?? list.length, isFiltered)}
        </p>
      )}

      {isLoading && <ListSkeleton variant="card" rows={3} label={M.loading} />}

      {!isLoading && error && (
        <InlineAlert message={error.message} onRetry={() => void refresh()} />
      )}

      {isReady && list.length === 0 && (
        <EmptyState
          icon={ShoppingBag}
          title={filters.find((item) => item.value === filter)?.empty ?? ''}
          description={isFiltered ? filteredHint : emptyHint}
          action={
            isFiltered && (
              <Button size="sm" variant="secondary" onClick={() => changeFilter(allKey)}>
                {M.viewAll}
              </Button>
            )
          }
        />
      )}

      {isReady && list.length > 0 && (
        <div className="space-y-3">
          {list.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onClick={onOpenOrder}
              showFinancials={perms.viewFinancials}
              hideCustomer={hideCustomer}
              timestampLabel={timestampOf(order)}
              actions={renderActions(order)}
            />
          ))}
        </div>
      )}

      {pagination && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onChange={(page) => updateFilters({ page })}
        />
      )}

      <OrderQuickActionDialogs actions={quickActions} />
    </div>
  );
}
