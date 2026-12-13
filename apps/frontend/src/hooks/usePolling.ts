import { useCallback, useEffect, useRef, useState } from 'react';

import { toApiError } from '../lib/api-error';

/**
 * Data that refreshes on its own (inbox, conversation). Refreshes keep the current data, so a
 * skeleton shows only on the first load. Calls `load` now and every `intervalMs` while the page
 * is visible, and again as soon as it becomes visible; answers of older calls are ignored.
 * `load` null pauses it.
 */
export function usePolling<T>(
  load: (() => Promise<T>) | null,
  intervalMs: number,
  fallbackMessage: string,
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(load !== null);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    if (!load) return;
    latest.current += 1;
    const requestId = latest.current;
    try {
      const result = await load();
      if (requestId !== latest.current) return;
      setData(result);
      setError(null);
    } catch (err) {
      if (requestId === latest.current) setError(toApiError(err, fallbackMessage).message);
    } finally {
      if (requestId === latest.current) setIsLoading(false);
    }
  }, [load, fallbackMessage]);

  useEffect(() => {
    if (!load) return undefined;
    const initial = async () => {
      await refresh();
    };
    void initial();
    // A hidden tab (phone locked, another app open) does not poll; it catches up when shown.
    const timer = setInterval(() => {
      if (document.visibilityState !== 'hidden') void refresh();
    }, intervalMs);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      latest.current += 1;
    };
  }, [load, refresh, intervalMs]);

  return { data, error, isLoading, refresh };
}
