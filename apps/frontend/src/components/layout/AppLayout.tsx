import { type CSSProperties, useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Calculator,
  CalendarDays,
  ChefHat,
  ClipboardList,
  Contact,
  FlaskConical,
  LineChart,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  Sparkles,
  Store,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';

import { authStore, can, useAuthStore } from '../../features/auth/auth.store';
import { useWaitingChats } from '../../features/chats/chats.hooks';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import {
  groupDrawerNavigation,
  ROUTE_PERMISSIONS,
  visibleNavigation,
  type NavIcon,
} from '../../routes/navigation';
import { OfflineBanner } from './OfflineBanner';
import { lockBodyScroll } from '../../lib/scroll-lock';

const ICONS: Record<NavIcon, LucideIcon> = {
  pos: Calculator,
  kds: ChefHat,
  chats: MessageCircle,
  metrics: LineChart,
  catalog: Store,
  dev: FlaskConical,
  users: Users,
  events: CalendarDays,
  combos: Sparkles,
  orders: ClipboardList,
  customers: Contact,
  settings: Settings,
};

export function AppLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const auth = useAuthStore();
  const userName = auth.user?.name?.trim() ?? '';
  const isOnline = useOnlineStatus();

  const initials =
    userName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'U';

  const bottomItems = visibleNavigation(auth, 'bottom');
  // Badge on the Chats button: customers waiting for a person.
  const waitingChats = useWaitingChats(can(auth, ROUTE_PERMISSIONS.chats));
  const drawerItems = visibleNavigation(auth, 'drawer');
  const showBottomNav = bottomItems.length > 1;
  const homePath = bottomItems[0]?.to ?? drawerItems[0]?.to ?? '/';
  const menuItems = showBottomNav ? drawerItems : [...bottomItems, ...drawerItems];
  const menuGroups = groupDrawerNavigation(menuItems);

  useEffect(() => {
    if (!isDrawerOpen) return;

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

      {/* Sidebar drawer backdrop */}
      {isDrawerOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setIsDrawerOpen(false)}
          className="fixed inset-0 z-60 cursor-default bg-black/20 backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Sidebar drawer */}
      <aside
        aria-label="Menú de opciones"
        aria-hidden={!isDrawerOpen}
        className={`pt-safe pb-safe fixed left-0 top-0 z-70 flex h-dvh w-72 transform flex-col bg-surface shadow-2xl transition-transform duration-300 ease-in-out ${
          isDrawerOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-surface-variant/30 px-4">
          <span className="font-display text-lg font-bold tracking-tight text-on-surface">
            Opciones
          </span>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            aria-label="Cerrar menú"
            className="-mr-2 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high/70 hover:text-on-surface"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Navegación secundaria"
          className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-4"
        >
          {menuGroups.map((group, groupIndex) => (
            <div
              key={group.id}
              className={groupIndex > 0 ? 'border-t border-surface-variant/20 pt-3' : undefined}
            >
              {group.label && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant/70">
                  {group.label}
                </p>
              )}
              <div className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const Icon = ICONS[item.icon];
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setIsDrawerOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-primary/10 font-semibold text-primary'
                            : 'text-on-surface-variant hover:bg-surface-container-high/70 hover:text-on-surface'
                        }`
                      }
                    >
                      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="mt-auto border-t border-surface-variant/30 pt-4">
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              aria-busy={isLoggingOut}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-error transition-colors hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
              {isLoggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </button>
          </div>
        </nav>
      </aside>

      {/* Global header */}
      <header className="pt-safe fixed top-0 z-50 w-full border-b border-surface-variant/10 bg-surface/90 shadow-[0_1px_6px_rgba(0,0,0,0.015)] backdrop-blur-xl">
        <div className="flex h-16 items-center justify-between px-4">
          <div className="flex flex-1 justify-start">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Abrir menú secundario"
              aria-expanded={isDrawerOpen}
              className="-ml-2 rounded-full p-2 text-on-surface-variant transition-all hover:bg-surface-container-high/70 hover:text-on-surface active:scale-95"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex select-none items-center justify-center">
            <Link
              to={homePath}
              aria-label="Ir a la vista principal"
              className="font-display text-xl font-bold leading-none tracking-tight text-primary transition-opacity hover:opacity-80 active:scale-95"
            >
              Naticake
            </Link>
          </div>

          <div className="flex flex-1 justify-end">
            <Link
              to="/profile"
              aria-label="Ir al perfil de usuario"
              className="relative rounded-full transition-all hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-95"
            >
              <div
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-primary-container text-xs font-bold text-white shadow-sm"
              >
                {initials}
              </div>
              {isOnline && (
                <span
                  aria-label="En línea"
                  className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-tertiary"
                />
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main
        className={`relative flex min-h-dvh w-full flex-col bg-surface pt-[calc(4rem+env(safe-area-inset-top))] ${
          showBottomNav
            ? 'pb-[calc(5rem+env(safe-area-inset-bottom))]'
            : 'pb-[calc(1rem+env(safe-area-inset-bottom))]'
        }`}
      >
        <Outlet />
      </main>

      {/* Bottom navigation (hidden when the role has a single primary view) */}
      {showBottomNav && (
        <nav
          aria-label="Navegación principal"
          className="pb-safe fixed bottom-0 z-40 w-full border-t border-surface-variant/20 bg-surface-container-lowest/95 shadow-[0_-4px_24px_rgba(0,0,0,0.04)] backdrop-blur-xl"
        >
          <div className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
            {bottomItems.map((item) => {
              const Icon = ICONS[item.icon];
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex h-12 min-w-16 flex-col items-center justify-center rounded-xl transition-all ${
                      isActive
                        ? 'scale-105 text-primary'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`
                  }
                >
                  <span className="relative">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                    {item.icon === 'chats' && waitingChats > 0 && (
                      <span className="absolute -right-2.5 -top-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-surface-container-lowest">
                        {waitingChats}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 text-[11px] font-medium">
                    {item.label}
                    {item.icon === 'chats' && waitingChats > 0 && (
                      <span className="sr-only">: {waitingChats} esperando respuesta</span>
                    )}
                  </span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
