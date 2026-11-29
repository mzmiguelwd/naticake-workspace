import { useCallback, useEffect, useState } from 'react';

import { toApiError } from '../../hooks/useRequest';
import { combosApi } from './combos.api';
import type { ComboItem } from './combos.types';

export function useCombos(onlyActive = false) {
  const [combos, setCombos] = useState<ComboItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await combosApi.list({ onlyActive });
        if (!active) return;
        setCombos(data);
      } catch (err: unknown) {
        if (!active) return;
        setError(toApiError(err, 'No se pudieron cargar los combos.').message);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [onlyActive, reloadTick]);

  return { combos, isLoading, error, refetch };
}
