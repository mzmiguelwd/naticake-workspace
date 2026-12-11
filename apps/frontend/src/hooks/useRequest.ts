import { useCallback, useEffect, useState } from 'react';

import { type ApiError, toApiError } from '../lib/api-error';

type RequestState<T> = { data: T | null; isLoading: boolean; error: ApiError | null };

/**
 * Runs `load` whenever `deps` change, ignoring answers that arrive after a newer request.
 * `retry` repeats the current request.
 */
export function useRequest<T>(
  load: () => Promise<T>,
  deps: readonly unknown[],
  fallbackMessage: string,
) {
  // Starts loading so the first render shows the skeleton, not an empty state.
  const [state, setState] = useState<RequestState<T>>({
    data: null,
    isLoading: true,
    error: null,
  });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const fetchData = async () => {
      setState((previous) => ({ ...previous, isLoading: true, error: null }));

      try {
        const data = await load();
        if (isCurrent) {
          setState({ data, isLoading: false, error: null });
        }
      } catch (error) {
        if (isCurrent) {
          setState((previous) => ({
            ...previous,
            isLoading: false,
            error: toApiError(error, fallbackMessage),
          }));
        }
      }
    };

    void fetchData();

    return () => {
      isCurrent = false;
    };
    // `load` is rebuilt on every render; the caller lists what really changes it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadCount]);

  const retry = useCallback(() => setReloadCount((count) => count + 1), []);

  return { ...state, retry };
}
