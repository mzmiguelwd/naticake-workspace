import { useMemo, useState } from 'react';
import { UtensilsCrossed, Wifi, WifiOff } from 'lucide-react';

import { FilterPills } from '../../components/ui/FilterPills';
import { PageHeader } from '../../components/ui/PageHeader';
import { ConflictState } from '../../components/ui/states/ConflictState';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { useCan } from '../auth/auth.store';
import { KitchenOrderCard } from './components/KitchenOrderCard';
import { KitchenSkeleton } from './components/KitchenSkeleton';
import { KDS_ADVANCE_PERMISSION, KDS_DELIVER_PERMISSION, KDS_MESSAGES } from './kitchen.constants';
import { useKitchenQueue, useLiveClock } from './kitchen.hooks';
import type { KdsFilter, KdsQueueItem } from './kitchen.types';

export function KitchenView() {
  const canAdvance = useCan(KDS_ADVANCE_PERMISSION);
  const canDeliver = useCan(KDS_DELIVER_PERMISSION);
  const nowMs = useLiveClock();
  const [activeFilter, setActiveFilter] = useState<KdsFilter>('ALL');

  const {
    orders,
    isLoading,
    error,
    connectionState,
    busyAction,
    conflictOrderId,
    clearConflict,
    refetch,
    transitionOrder,
  } = useKitchenQueue();

  const { pendingOrders, inPrepOrders, readyOrders } = useMemo(
    () => ({
      pendingOrders: orders.filter((order) => order.status === 'PENDING'),
      inPrepOrders: orders.filter((order) => order.status === 'IN_PREPARATION'),
      readyOrders: orders.filter((order) => order.status === 'READY'),
    }),
    [orders],
  );

  const filterOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: `Todos (${orders.length})` },
      { value: 'PENDING' as const, label: `Por preparar (${pendingOrders.length})` },
      { value: 'IN_PREPARATION' as const, label: `En preparación (${inPrepOrders.length})` },
      { value: 'READY' as const, label: `Listos (${readyOrders.length})` },
    ],
    [orders.length, pendingOrders.length, inPrepOrders.length, readyOrders.length],
  );

  const isConnected = connectionState === 'connected';

  function renderColumn(
    id: string,
    title: string,
    badgeClass: string,
    emptyText: string,
    items: KdsQueueItem[],
    isSingleColumn: boolean,
  ) {
    return (
      <section key={id} aria-labelledby={id} className="flex flex-col gap-3">
        <h2
          id={id}
          className="flex items-center justify-between text-sm font-bold uppercase tracking-wider text-on-surface-variant"
        >
          <span>{title}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs tabular-nums ${badgeClass}`}>
            {items.length}
          </span>
        </h2>

        {items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-surface-variant/40 p-6 text-center text-sm text-on-surface-variant">
            {emptyText}
          </p>
        ) : (
          <div
            className={
              isSingleColumn ? 'grid gap-4 md:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-3'
            }
          >
            {items.map((order) => (
              <KitchenOrderCard
                key={order.id}
                order={order}
                nowMs={nowMs}
                canAdvance={canAdvance}
                canDeliver={canDeliver}
                busyTarget={busyAction?.orderId === order.id ? busyAction.target : null}
                onTransition={(target, to) => void transitionOrder(target, to)}
              />
            ))}
          </div>
        )}
      </section>
    );
  }

  function renderContent() {
    if (isLoading) return <KitchenSkeleton />;
    if (error) return <ErrorState message={error} onRetry={refetch} />;
    if (orders.length === 0) {
      return (
        <EmptyState
          icon={UtensilsCrossed}
          title={KDS_MESSAGES.emptyQueue}
          description="Los nuevos pedidos aparecerán aquí automáticamente."
        />
      );
    }

    const isSingleColumn = activeFilter !== 'ALL';

    const columns = [
      {
        status: 'PENDING' as const,
        node: renderColumn(
          'kds-pending-heading',
          'Por preparar',
          'bg-surface-variant/30 text-on-surface',
          KDS_MESSAGES.emptyPending,
          pendingOrders,
          isSingleColumn,
        ),
      },
      {
        status: 'IN_PREPARATION' as const,
        node: renderColumn(
          'kds-in-prep-heading',
          'En preparación',
          'bg-primary/15 text-primary',
          KDS_MESSAGES.emptyInPreparation,
          inPrepOrders,
          isSingleColumn,
        ),
      },
      {
        status: 'READY' as const,
        node: renderColumn(
          'kds-ready-heading',
          'Listos',
          'bg-tertiary/15 text-tertiary',
          KDS_MESSAGES.emptyReady,
          readyOrders,
          isSingleColumn,
        ),
      },
    ];

    const visibleColumns =
      activeFilter === 'ALL' ? columns : columns.filter((col) => col.status === activeFilter);

    const gridClass =
      activeFilter === 'ALL' ? 'grid gap-6 md:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-6';

    return <div className={gridClass}>{visibleColumns.map((col) => col.node)}</div>;
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 pb-24">
      <PageHeader
        title="Cocina"
        description="Cola en vivo ordenada por hora de entrega."
        actions={
          <div className="inline-flex items-center gap-2 rounded-xl border border-surface-variant/20 bg-surface-container-lowest px-3 py-1.5 shadow-sm">
            {isConnected ? (
              <Wifi className="h-3.5 w-3.5 text-tertiary" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            )}
            <span className="text-[11px] font-bold uppercase tracking-wide text-on-surface">
              {isConnected ? 'En vivo' : 'Reconectando'}
            </span>
          </div>
        }
      />

      {connectionState === 'reconnecting' && (
        <output className="flex items-center gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{KDS_MESSAGES.reconnecting}</span>
        </output>
      )}

      {conflictOrderId && (
        <ConflictState
          onRefresh={() => {
            clearConflict();
            refetch();
          }}
          onRetry={clearConflict}
        />
      )}

      {!isLoading && !error && orders.length > 0 && (
        <FilterPills
          options={filterOptions}
          value={activeFilter}
          onChange={setActiveFilter}
          ariaLabel="Filtrar pedidos por estado en cocina"
        />
      )}

      {renderContent()}
    </div>
  );
}
