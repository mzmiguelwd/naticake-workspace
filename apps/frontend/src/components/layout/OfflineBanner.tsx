import { WifiOff } from 'lucide-react';

import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { LAYOUT_MESSAGES } from './layout.messages';

interface OfflineBannerProps {
  /** Shows the banner even when the browser is online. Only for the state demo page. */
  forceVisible?: boolean;
}

/** Shown under the top bar while the device is offline. */
export function OfflineBanner({ forceVisible = false }: Readonly<OfflineBannerProps>) {
  const isOnline = useOnlineStatus();

  if (isOnline && !forceVisible) return null;

  return (
    <output
      aria-live="polite"
      className="fixed inset-x-0 top-[calc(4rem+env(safe-area-inset-top))] z-55 flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-100 px-4 py-2.5 text-sm font-medium text-amber-950"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
      <span>{LAYOUT_MESSAGES.offline}</span>
    </output>
  );
}
