import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouteError } from 'react-router-dom';

import { UI_MESSAGES } from '../../components/ui/ui.messages';
import { CHUNK_RELOAD_STORAGE_KEY, ERROR_PAGE_MESSAGES } from './error.constants';
import { canAutoReload, isChunkLoadError } from './error.utils';
import { StatusPage } from './StatusPage';

const M = ERROR_PAGE_MESSAGES.unexpected;

// Storage can be unavailable (private mode, blocked): then it simply does not auto-reload.
function readLastReload(): number | null {
  try {
    const value = Number(sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function rememberReload(now: number): boolean {
  try {
    sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
    return true;
  } catch {
    return false;
  }
}

/**
 * Shown instead of a screen that crashed. A screen file missing after a new deploy reloads the
 * app once on its own (the new version loads); anything else offers a reload button.
 */
export function AppErrorView({ fullScreen = false }: Readonly<{ fullScreen?: boolean }>) {
  const error = useRouteError();
  const [reloading] = useState(() => {
    const now = Date.now();
    return isChunkLoadError(error) && canAutoReload(readLastReload(), now) && rememberReload(now);
  });

  useEffect(() => {
    if (reloading) window.location.reload();
  }, [reloading]);

  if (reloading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-on-surface-variant">
        {UI_MESSAGES.loading}
      </div>
    );
  }

  return (
    <StatusPage
      icon={AlertTriangle}
      tone="error"
      title={M.title}
      description={M.description}
      fullScreen={fullScreen}
      action={{ label: M.reload, icon: RefreshCw, onClick: () => window.location.reload() }}
    />
  );
}
