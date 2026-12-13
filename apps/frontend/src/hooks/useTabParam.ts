import { useSearchParams } from 'react-router-dom';

/**
 * The active tab kept in the URL (`?tab=…`), so a reload or a shared link opens the same tab.
 * The default tab leaves the param out; switching tabs replaces the history entry and scrolls up.
 */
export function useTabParam<Tab extends string>(
  param: string,
  tabs: readonly Tab[],
  defaultTab: Tab,
): [Tab, (tab: Tab) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const current = searchParams.get(param);
  const activeTab = tabs.find((tab) => tab === current) ?? defaultTab;

  const selectTab = (tab: Tab) => {
    if (tab === activeTab) return;
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (tab === defaultTab) next.delete(param);
        else next.set(param, tab);
        return next;
      },
      { replace: true },
    );
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  return [activeTab, selectTab];
}
