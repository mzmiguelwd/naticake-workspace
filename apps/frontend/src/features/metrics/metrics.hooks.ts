import { useCallback, useEffect, useState } from 'react';

import { ApiError } from '../../lib/api-error';
import { metricsApi } from './metrics.api';
import type {
  DateRange,
  PreparationTimesReportData,
  RetentionReportData,
  SalesGroupBy,
  SalesReportData,
} from './metrics.types';

interface MetricsState {
  sales: SalesReportData | null;
  retention: RetentionReportData | null;
  prepTimes: PreparationTimesReportData | null;
  isLoading: boolean;
  error: string | null;
}

export function useMetricsReports(range: DateRange, groupBy: SalesGroupBy) {
  const { from, to } = range;
  const [state, setState] = useState<MetricsState>({
    sales: null,
    retention: null,
    prepTimes: null,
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
        const currentRange = { from, to };
        const [salesRes, retentionRes, prepRes] = await Promise.all([
          metricsApi.getSales(currentRange, groupBy),
          metricsApi.getRetention(currentRange),
          metricsApi.getPreparationTimes(currentRange),
        ]);

        if (cancelled) return;

        setState({
          sales: salesRes.data,
          retention: retentionRes.data,
          prepTimes: prepRes.data,
          isLoading: false,
          error: null,
        });
      } catch (err) {
        if (cancelled) return;

        const message =
          err instanceof ApiError ? err.message : 'No pudimos cargar las métricas en este momento.';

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
