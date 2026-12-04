import { useCallback, useEffect, useRef, useState } from 'react';

import type { ApiError } from '../../lib/api-error';
import { toApiError } from '../../hooks/useRequest';
import { ordersApi } from './orders.api';
import {
  FIRST_PAGE,
  ORDERS_ERROR_CODES,
  READY_ORDERS_MESSAGES,
  READY_ORDERS_POLL_MS,
} from './orders.constants';
import type { OrderDetail, OrderFilters, OrderListItem, PaginatedOrders } from './orders.types';

type DeliveryNotice = { type: 'conflict' | 'error'; message: string };

const DEFAULT_ORDER_FILTERS: OrderFilters = { page: FIRST_PAGE };

export function useOrders(initialFilters: OrderFilters = DEFAULT_ORDER_FILTERS) {
  const [filters, setFilters] = useState<OrderFilters>(initialFilters);
  const [data, setData] = useState<PaginatedOrders | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const previousData = useRef<PaginatedOrders | null>(null);
  const latestRequest = useRef(0);

  const loadData = useCallback(async () => {
    latestRequest.current += 1;
    const requestId = latestRequest.current;

    try {
      setIsLoading(true);
      const response = await ordersApi.list(filters);

      if (requestId !== latestRequest.current) return;

      const lastPage = Math.max(response.pagination.totalPages, FIRST_PAGE);
      const currentPage = filters.page ?? FIRST_PAGE;
      if (currentPage > lastPage) {
        setFilters((prev) => ({ ...prev, page: lastPage }));
        return;
      }

      setData(response);
      previousData.current = response;
      setError(null);
      setIsOffline(false);
    } catch (err) {
      if (requestId !== latestRequest.current) return;

      if (!navigator.onLine) {
        setIsOffline(true);
        setData(previousData.current); // EC-07: Keep previous data
      } else {
        setError(toApiError(err, 'No fue posible cargar los pedidos.'));
      }
    } finally {
      if (requestId === latestRequest.current) {
        setIsLoading(false);
      }
    }
  }, [filters]);

  useEffect(() => {
    const loadInitial = async () => {
      await loadData();
    };
    void loadInitial();
  }, [loadData]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      const load = async () => {
        await loadData();
      };
      void load();
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loadData]);

  const updateFilters = useCallback((newFilters: Partial<OrderFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters, page: newFilters.page ?? FIRST_PAGE }));
  }, []);

  return {
    data,
    isLoading,
    error,
    isOffline,
    filters,
    updateFilters,
    refresh: loadData,
  };
}

export function useOrderDetail(orderId: string) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const latestRequest = useRef(0);

  const loadDetail = useCallback(async () => {
    latestRequest.current += 1;
    const requestId = latestRequest.current;

    try {
      setIsLoading(true);
      setError(null);
      const data = await ordersApi.getDetail(orderId);
      if (requestId !== latestRequest.current) return;
      setOrder(data);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(toApiError(err, 'No fue posible cargar el detalle del pedido.'));
    } finally {
      if (requestId === latestRequest.current) {
        setIsLoading(false);
      }
    }
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;

    const loadInitial = async () => {
      await loadDetail();
    };
    void loadInitial();

    return () => {
      latestRequest.current += 1;
    };
  }, [loadDetail, orderId]);

  return { order, isLoading, error, refresh: loadDetail };
}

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
      setError(null);

      const { data, pagination } = await ordersApi.listReady(page);
      if (requestId !== latestRequest.current) return;

      setOrders(
        [...data].sort(
          (a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime(),
        ),
      );

      const lastPage = Math.max(pagination.totalPages, FIRST_PAGE);

      setTotalPages(lastPage);

      setError(null);
      // The last orders of a page were delivered: go back to the last page that exists.
      if (page > lastPage) {
        setPage(lastPage);
      }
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

        // Sincronizar la paginación y confirmar el estado real del servidor.
        void refresh();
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
