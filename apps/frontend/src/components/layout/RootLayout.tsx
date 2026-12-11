import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

/** Root layout that resets window scroll position on every route pathname change. */
export function RootLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return <Outlet />;
}
