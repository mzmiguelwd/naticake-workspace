import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

type PanelState = { panelParam?: string } | null;

/**
 * The id of the open panel lives in the URL (`?order=…`), so reload, deep links and the back
 * button work (docs/architecture/ui-patterns.md, rule 4). Opening adds a history entry;
 * closing goes back to it when this screen opened the panel, otherwise it just drops the param.
 */
export function usePanelParam(name: string): [string | null, (value: string | null) => void] {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const value = params.get(name);
  const openedHere = (location.state as PanelState)?.panelParam === name;

  const setValue = useCallback(
    (next: string | null) => {
      if (next === value) return;
      if (next === null && openedHere) {
        navigate(-1);
        return;
      }
      setParams(
        (current) => {
          const updated = new URLSearchParams(current);
          if (next === null) updated.delete(name);
          else updated.set(name, next);
          return updated;
        },
        next === null
          ? { replace: true }
          : { replace: value !== null, state: { panelParam: name } },
      );
    },
    [name, navigate, openedHere, setParams, value],
  );

  return [value, setValue];
}
