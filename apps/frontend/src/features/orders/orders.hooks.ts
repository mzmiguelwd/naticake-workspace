import { useCallback, useEffect, useRef, useState } from 'react';

import type { ApiError } from '../../lib/api-error';
import { toApiError } from '../../hooks/useRequest';
import { ordersApi } from './orders.api';
import { FIRST_PAGE, ORDER_CARD_MESSAGES } from './orders.constants';
import type { OrderDetail, OrderFilters, PaginatedOrders } from './orders.types';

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
        setError(toApiError(err, ORDER_CARD_MESSAGES.loadListFailed));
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
      setError(toApiError(err, ORDER_CARD_MESSAGES.loadDetailFailed));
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
