import { useEffect, useState } from 'react';

interface OfflineBannerProps {
  /** Shows the banner even when the browser is online. Only for the state demo page. */
  forceVisible?: boolean;
}

export function OfflineBanner({ forceVisible = false }: Readonly<OfflineBannerProps>) {
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline && !forceVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 inset-x-0 z-55 flex justify-center border-b border-amber-200 bg-amber-100 px-4 py-3 text-amber-950"
    >
      <p className="text-sm font-medium">Sin conexión. Reintentando…</p>
    </div>
  );
}
