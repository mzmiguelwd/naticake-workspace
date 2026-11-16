import { AlertCircle, RefreshCw, X } from 'lucide-react';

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
    <div className="flex flex-col animate-in fade-in slide-in-from-right-2 duration-300 px-4 py-2 space-y-4">
      <div className="flex items-center justify-between pb-1">
        <div>
          <h2 className="text-base font-bold text-on-surface">{MESSAGES.title}</h2>
          <p className="text-xs text-on-surface-variant">{formatReadyCount(orders.length)}</p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-surface-variant/20 bg-surface text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/10 active:scale-95 transition-all shadow-sm"
          title={MESSAGES.refreshTitle}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{MESSAGES.refresh}</span>
        </button>
      </div>

      {/* EC-09 (conflict) and any other failed delivery */}
      {notice && (
        <div
          role="alert"
          aria-live="assertive"
          className={`flex items-start justify-between gap-3 p-4 rounded-2xl border shadow-sm animate-in fade-in ${
            notice.type === 'conflict'
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-red-300 bg-red-50 text-red-950'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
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
            className="p-1 rounded-lg hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* EC-01 */}
      {isLoading && isEmpty && <ReadyOrdersSkeleton />}

      {/* EC-03 */}
      {!isLoading && error && isEmpty && (
        <ErrorState message={error.message} onRetry={() => void refresh()} />
      )}

      {/* EC-02 */}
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
