import { AlertCircle, RefreshCw, X } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Pagination } from '../../../components/ui/Pagination';
import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { READY_ORDERS_MESSAGES as MESSAGES } from '../orders.constants';
import { useReadyOrders } from '../orders.hooks';
import { formatReadyCount } from '../orders.utils';
import { ReadyOrderCard } from './ReadyOrderCard';
import { ReadyOrdersSkeleton } from './ReadyOrdersSkeleton';

export function ReadyOrdersTab() {
  const {
    orders,
    page,
    setPage,
    totalPages,
    isLoading,
    error,
    deliveringId,
    notice,
    clearNotice,
    refresh,
    deliver,
  } = useReadyOrders();

  const isEmpty = orders.length === 0;

  return (
    <div className="flex flex-col space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-on-surface">{MESSAGES.title}</h2>
          <p className="text-xs text-on-surface-variant">{formatReadyCount(orders.length)}</p>
        </div>

        <Button
          size="sm"
          variant="secondary"
          icon={RefreshCw}
          onClick={() => void refresh()}
          title={MESSAGES.refreshTitle}
        >
          {MESSAGES.refresh}
        </Button>
      </div>

      {notice && (
        <div
          role="alert"
          aria-live="assertive"
          className={`flex items-start justify-between gap-3 rounded-2xl border p-4 shadow-sm ${
            notice.type === 'conflict'
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-red-300 bg-red-50 text-red-950'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold">
                {notice.type === 'conflict' ? MESSAGES.conflictTitle : MESSAGES.errorTitle}
              </h3>
              <p className="text-xs">{notice.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearNotice}
            aria-label={MESSAGES.closeNotice}
            className="rounded-lg p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {isLoading && isEmpty && <ReadyOrdersSkeleton />}

      {!isLoading && error && isEmpty && (
        <ErrorState message={error.message} onRetry={() => void refresh()} />
      )}

      {!isLoading && !error && isEmpty && (
        <EmptyState title={MESSAGES.emptyTitle} description={MESSAGES.emptyDescription} />
      )}

      {!isEmpty && (
        <div className="space-y-3">
          {orders.map((order) => (
            <ReadyOrderCard
              key={order.id}
              order={order}
              isDelivering={deliveringId === order.id}
              onDeliver={(orderId) => void deliver(orderId)}
            />
          ))}
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
