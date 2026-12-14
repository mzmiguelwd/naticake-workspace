import { type CSSProperties, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';

import { disableNotificationsOnLogout } from '../../features/notifications/notifications.client';
import { authStore, can, useAuthStore } from '../../features/auth/auth.store';
import { useWaitingChats } from '../../features/chats/chats.hooks';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { lockBodyScroll } from '../../lib/scroll-lock';
import {
  groupDrawerNavigation,
  ROUTE_PERMISSIONS,
  visibleNavigation,
} from '../../routes/navigation';
import { AppDrawer } from './AppDrawer';
import { AppHeader } from './AppHeader';
import { BottomNav } from './BottomNav';
import { OfflineBanner } from './OfflineBanner';

/**
 * The signed-in shell: top bar, side menu, the screen and, when the role has more than one main
 * screen, the bottom navigation.
 */
export function AppLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const auth = useAuthStore();
  const isOnline = useOnlineStatus();

  const bottomItems = visibleNavigation(auth, 'bottom');
  const waitingChats = useWaitingChats(can(auth, ROUTE_PERMISSIONS.chats));
  const drawerItems = visibleNavigation(auth, 'drawer');
  const showBottomNav = bottomItems.length > 1;
  const homePath = bottomItems[0]?.to ?? drawerItems[0]?.to ?? '/';
  const menuItems = showBottomNav ? drawerItems : [...bottomItems, ...drawerItems];

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const releaseScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      releaseScroll();
    };
  }, [isDrawerOpen]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await disableNotificationsOnLogout();
      await authStore.logout();
      setIsDrawerOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div
      className="flex min-h-dvh flex-col overflow-x-hidden bg-surface font-body text-on-surface selection:bg-primary/20 selection:text-primary"
      // Panels on phones sit between the top bar and the bottom navigation (when there is one).
      style={
        {
          '--app-bottom-nav-height': showBottomNav
            ? 'calc(4rem + env(safe-area-inset-bottom))'
            : '0px',
        } as CSSProperties
      }
    >
      <OfflineBanner />

      <AppDrawer
        isOpen={isDrawerOpen}
        groups={groupDrawerNavigation(menuItems)}
        isLoggingOut={isLoggingOut}
        onClose={() => setIsDrawerOpen(false)}
        onLogout={() => void handleLogout()}
      />

      <AppHeader
        homePath={homePath}
        userName={auth.user?.name ?? ''}
        isOnline={isOnline}
        isMenuOpen={isDrawerOpen}
        onOpenMenu={() => setIsDrawerOpen(true)}
      />

      <main
        className={`relative flex min-h-dvh w-full flex-col bg-surface pt-[calc(4rem+env(safe-area-inset-top))] ${
          showBottomNav
            ? 'pb-[calc(5rem+env(safe-area-inset-bottom))]'
            : 'pb-[calc(1rem+env(safe-area-inset-bottom))]'
        }`}
      >
        <Outlet />
      </main>

      {showBottomNav && <BottomNav items={bottomItems} waitingChats={waitingChats} />}
    </div>
  );
}
