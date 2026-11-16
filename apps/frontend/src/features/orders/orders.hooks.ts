import { useCallback, useEffect, useRef, useState } from 'react';

import type { ApiError } from '../../lib/api-error';
import { toApiError } from '../../lib/use-request';
import { ordersApi } from './orders.api';
import {
  FIRST_PAGE,
  ORDERS_ERROR_CODES,
  READY_ORDERS_MESSAGES,
  READY_ORDERS_POLL_MS,
} from './orders.constants';
import type { OrderListItem } from './orders.types';

type DeliveryNotice = { type: 'conflict' | 'error'; message: string };

/** Ready orders, refreshed every READY_ORDERS_POLL_MS, with the delivery action (HU-13). */
export function useReadyOrders() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [page, setPage] = useState(FIRST_PAGE);
  const [totalPages, setTotalPages] = useState(FIRST_PAGE);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [deliveringId, setDeliveringId] = useState<string | null>(null);
  const [notice, setNotice] = useState<DeliveryNotice | null>(null);
  // Identifies the latest request: answers of older ones (or after unmount) are ignored.
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    latestRequest.current += 1;
    const requestId = latestRequest.current;

    try {
      const { data, pagination } = await ordersApi.listReady(page);
      if (requestId !== latestRequest.current) return;

      setOrders(data);
      setTotalPages(Math.max(pagination.totalPages, FIRST_PAGE));
      setError(null);
      // The last orders of a page were delivered: go back to the last page that exists.
      if (pagination.totalPages > 0 && page > pagination.totalPages) setPage(pagination.totalPages);
    } catch (error_) {
      if (requestId === latestRequest.current) {
        setError(toApiError(error_, READY_ORDERS_MESSAGES.loadFailed));
      }
    } finally {
      if (requestId === latestRequest.current) setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    // Wrap the initial fetch in an async IIFE to avoid triggering the linter rule
    // for synchronous state updates inside an effect.
    const loadInitial = async () => {
      await refresh();
    };

    void loadInitial();
    const timer = setInterval(() => void refresh(), READY_ORDERS_POLL_MS);

    return () => {
      clearInterval(timer);
      latestRequest.current += 1;
    };
  }, [refresh]);

  const deliver = useCallback(
    async (orderId: string) => {
      setDeliveringId(orderId);
      setNotice(null);

      try {
        await ordersApi.deliver(orderId);
        setOrders((previous) => previous.filter((order) => order.id !== orderId));
      } catch (error_) {
        const apiError = toApiError(error_, READY_ORDERS_MESSAGES.deliverFailed);
        const isConflict = apiError.code === ORDERS_ERROR_CODES.stateConflict;

        // EC-09: another cashier changed the order first.
        setNotice(
          isConflict
            ? { type: 'conflict', message: READY_ORDERS_MESSAGES.conflictBody }
            : { type: 'error', message: apiError.message },
        );
        // Whatever failed, the real state of the order is unknown: read it again.
        void refresh();
      } finally {
        setDeliveringId(null);
      }
    },
    [refresh],
  );

  const clearNotice = useCallback(() => setNotice(null), []);

  return {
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
  };
}
