import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '../../lib/api-error';
import { toast } from '../../lib/toast.store';
import { kitchenApi } from './kitchen.api';
import {
  KDS_FALLBACK_POLL_MS,
  KDS_MESSAGES,
  KDS_RECONNECT_INITIAL_MS,
  KDS_RECONNECT_MAX_MS,
  KDS_SSE_EVENTS,
  KDS_TIMER_TICK_MS,
  STATE_CONFLICT_CODE,
} from './kitchen.constants';
import type {
  KdsConnectionState,
  KdsQueueItem,
  KdsRemovedPayload,
  KdsTransitionTarget,
} from './kitchen.types';
import { formatOrderNumber, removeQueueItem, sortQueue, upsertQueueItem } from './kitchen.utils';

export function useLiveClock(intervalMs = KDS_TIMER_TICK_MS): number {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return nowMs;
}

export function useKitchenQueue() {
  const [orders, setOrders] = useState<KdsQueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<KdsConnectionState>('connecting');
  const [busyAction, setBusyAction] = useState<{
    orderId: string;
    target: KdsTransitionTarget;
  } | null>(null);
  const [conflictOrderId, setConflictOrderId] = useState<string | null>(null);
  const [notifyingId, setNotifyingId] = useState<string | null>(null);

  const hasLoadedRef = useRef(false);

  const fetchQueue = useCallback(async () => {
    try {
      const response = await kitchenApi.getQueue();
      setOrders(sortQueue(response.data));
      setError(null);
      hasLoadedRef.current = true;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : KDS_MESSAGES.loadError;
      if (!hasLoadedRef.current) {
        setError(message);
      } else {
        setConnectionState('reconnecting');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load + 30s fallback poll
  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await kitchenApi.getQueue();
        if (!active) return;
        setOrders(sortQueue(response.data));
        setError(null);
        hasLoadedRef.current = true;
      } catch (err) {
        if (!active) return;
        const message = err instanceof ApiError ? err.message : KDS_MESSAGES.loadError;
        if (!hasLoadedRef.current) {
          setError(message);
        } else {
          setConnectionState('reconnecting');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    const pollId = setInterval(() => void load(), KDS_FALLBACK_POLL_MS);

    return () => {
      active = false;
      clearInterval(pollId);
    };
  }, []);

  // SSE subscription with exponential backoff (1s, 2s, 4s... max 30s) and resync on reconnect
  useEffect(() => {
    if (typeof EventSource === 'undefined') return;

    let closed = false;
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const scheduleReconnect = () => {
      if (closed) return;
      setConnectionState('reconnecting');
      const delay = Math.min(KDS_RECONNECT_INITIAL_MS * 2 ** attempt, KDS_RECONNECT_MAX_MS);
      attempt += 1;
      retryTimer = setTimeout(() => void connect(true), delay);
    };

    const connect = async (isReconnect: boolean) => {
      if (closed) return;

      try {
        const { ticket } = await kitchenApi.createStreamTicket();
        if (closed) return;

        source = new EventSource(kitchenApi.streamUrl(ticket));

        source.onopen = () => {
          attempt = 0;
          setConnectionState('connected');
          if (isReconnect) {
            void fetchQueue();
          }
        };

        source.addEventListener(KDS_SSE_EVENTS.statusChanged, (event) => {
          try {
            const item = JSON.parse((event as MessageEvent<string>).data) as KdsQueueItem;
            setOrders((prev) => upsertQueueItem(prev, item));
          } catch {
            // Ignore malformed frame; fallback poll will resync.
          }
        });

        source.addEventListener(KDS_SSE_EVENTS.removed, (event) => {
          try {
            const payload = JSON.parse((event as MessageEvent<string>).data) as KdsRemovedPayload;
            setOrders((prev) => removeQueueItem(prev, payload.id));
          } catch {
            // Ignore malformed frame.
          }
        });

        source.onerror = () => {
          source?.close();
          source = null;
          scheduleReconnect();
        };
      } catch {
        scheduleReconnect();
      }
    };

    void connect(false);

    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      source?.close();
    };
  }, [fetchQueue]);

  const transitionOrder = useCallback(
    async (order: KdsQueueItem, to: KdsTransitionTarget) => {
      setBusyAction({ orderId: order.id, target: to });
      setConflictOrderId(null);

      try {
        await kitchenApi.transitionOrder(order.id, to);
        const label = formatOrderNumber(order.orderNumber, order.isTest);

        if (to === 'DELIVERED') {
          setOrders((prev) => removeQueueItem(prev, order.id));
          toast.success(KDS_MESSAGES.orderDelivered(label));
        } else {
          if (to === 'READY') {
            toast.success(KDS_MESSAGES.orderReady(label));
          }
          await fetchQueue();
        }
      } catch (err) {
        if (err instanceof ApiError && err.code === STATE_CONFLICT_CODE) {
          setConflictOrderId(order.id);
          toast.warning(KDS_MESSAGES.conflict);
          await fetchQueue();
        } else {
          const message = err instanceof ApiError ? err.message : KDS_MESSAGES.transitionError;
          toast.error(message);
        }
      } finally {
        setBusyAction(null);
      }
    },
    [fetchQueue],
  );

  const notifyCustomer = useCallback(async (order: KdsQueueItem) => {
    setNotifyingId(order.id);

    try {
      const { readyNotifiedAt } = await kitchenApi.notifyCustomer(order.id);
      setOrders((prev) =>
        prev.map((item) => (item.id === order.id ? { ...item, readyNotifiedAt } : item)),
      );
      toast.success(
        KDS_MESSAGES.customerNotified(formatOrderNumber(order.orderNumber, order.isTest)),
      );
    } catch (err) {
      // The backend says what to do instead (e.g. call the customer outside WhatsApp's window).
      toast.error(err instanceof ApiError ? err.message : KDS_MESSAGES.notifyError);
    } finally {
      setNotifyingId(null);
    }
  }, []);

  return {
    orders,
    isLoading,
    error,
    connectionState,
    busyAction,
    conflictOrderId,
    clearConflict: () => setConflictOrderId(null),
    refetch: () => {
      setIsLoading(true);
      void fetchQueue();
    },
    transitionOrder,
    notifyingId,
    notifyCustomer,
  };
}
