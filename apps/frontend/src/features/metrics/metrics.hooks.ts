import { useCallback, useEffect, useState } from 'react';

import { ApiError, apiErrorSummary } from '../../lib/api-error';
import { metricsApi } from './metrics.api';
import type { DateRange, SalesGroupBy, SalesReportData } from './metrics.types';
import { METRICS_MESSAGES } from './metrics.constants';

interface SalesMetricsState {
  sales: SalesReportData | null;
  isLoading: boolean;
  error: string | null;
}

export function useMetricsReports(range: DateRange, groupBy: SalesGroupBy) {
  const { from, to } = range;
  const [state, setState] = useState<SalesMetricsState>({
    sales: null,
    isLoading: true,
    error: null,
  });
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const salesRes = await metricsApi.getSales({ from, to }, groupBy);
        if (cancelled) return;

        setState({
          sales: salesRes.data,
          isLoading: false,
          error: null,
        });
      } catch (err) {
        if (cancelled) return;

        const message =
          err instanceof ApiError ? apiErrorSummary(err) : METRICS_MESSAGES.loadFailed;

        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: message,
        }));
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [from, to, groupBy, reloadTick]);

  return {
    ...state,
    refetch,
  };
}
