import { useState } from 'react';
import { Outlet, NavLink, Link } from 'react-router-dom';
import {
  Store,
  ChefHat,
  Calculator,
  LineChart,
  FlaskConical,
  Users,
  ListChecks,
  Menu,
  X,
  LogOut,
} from 'lucide-react';

import { authStore, useAuthStore } from '../../../features/auth/auth.store';
import { visibleNavigation, type NavIcon } from '../../../routes/navigation';
import { OfflineBanner } from './OfflineBanner';

const ICONS: Record<NavIcon, typeof Store> = {
  pos: Calculator,
  orders: ListChecks,
  kds: ChefHat,
  dashboard: LineChart,
  catalog: Store,
  sandbox: FlaskConical,
  users: Users,
};

export function AppLayout() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const auth = useAuthStore();

  const bottomItems = visibleNavigation(auth, 'bottom');
  const drawerItems = visibleNavigation(auth, 'drawer');

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await authStore.logout();
    setIsDrawerOpen(false);
  };

  return (
    <div className="bg-surface font-body-md text-on-surface flex flex-col min-h-screen overflow-x-hidden">
      <OfflineBanner />

      {/* 1. SIDEBAR DRAWER */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/20 backdrop-blur-sm transition-opacity"
          onClick={() => setIsDrawerOpen(false)}
        />
      )}

      <div
        className={`fixed top-0 left-0 h-full w-72 bg-surface shadow-2xl z-70 transform transition-transform duration-300 ease-in-out ${
          isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-surface-variant/30">
          <span className="font-headline-sm font-bold text-on-surface tracking-tight">
            Opciones
          </span>
          <button
            onClick={() => setIsDrawerOpen(false)}
            aria-label="Cerrar menú"
            className="p-2 -mr-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/30 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 py-4 px-3 flex flex-col gap-1 overflow-y-auto">
          {drawerItems.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-3 rounded-xl transition-colors font-medium text-sm ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-on-surface-variant hover:bg-surface-variant/30 hover:text-on-surface'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </NavLink>
            );
          })}

          <div className="mt-auto pt-4 border-t border-surface-variant/30">
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              aria-busy={isLoggingOut}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-error hover:bg-error/10 transition-colors font-medium text-sm disabled:cursor-not-allowed disabled:opacity-70"
            >
              <LogOut className="w-5 h-5" />
              {isLoggingOut ? 'Cerrando sesión…' : 'Cerrar Sesión'}
            </button>
          </div>
        </div>
      </div>

      {/* 2. HEADER GLOBAL */}
      <header className="fixed top-0 w-full z-50 pt-safe bg-surface/90 backdrop-blur-xl border-b border-surface-variant/10 shadow-[0_1px_6px_rgba(0,0,0,0.015)]">
        <div className="h-16 px-4 flex items-center justify-between">
          <div className="flex-1 flex justify-start">
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="p-2 -ml-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/20 active:scale-95 rounded-full transition-all"
              aria-label="Abrir menú secundario"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 select-none">
            <span className="font-display text-lg font-bold tracking-tight text-primary leading-none">
              Naticake
            </span>
            <span className="inline-flex items-center gap-1.5 bg-tertiary/10 border border-tertiary/10 px-2.5 pt-1 pb-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span>
              <span className="font-label-sm text-[9px] text-tertiary font-bold tracking-wider uppercase leading-none mt-px">
                En línea
              </span>
            </span>
          </div>

          <div className="flex-1 flex justify-end">
            <Link
              to="/profile"
              className="relative active:scale-95 hover:brightness-95 transition-all focus:outline-none focus:ring-2 focus:ring-primary/40 rounded-full"
            >
              <div className="relative">
                <img
                  alt="Perfil de usuario"
                  className="w-9 h-9 rounded-full object-cover border-2 border-surface shadow-sm"
                  src="https://ui-avatars.com/api/?name=Staff&background=d9776e&color=fff"
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-tertiary border-2 border-surface rounded-full"></span>
              </div>
            </Link>
          </div>
        </div>
      </header>

      {/* 3. CONTENEDOR PRINCIPAL */}
      <main className="flex flex-col relative w-full pt-16 pb-20 bg-surface min-h-screen">
        <Outlet />
      </main>

      {/* 4. BOTTOM NAVIGATION: only what the user may open */}
      <nav className="fixed bottom-0 w-full z-40 pb-safe bg-surface-container-lowest/95 backdrop-blur-xl border-t border-surface-variant/20 shadow-[0_-4px_24px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-around h-16 px-2 max-w-md mx-auto">
          {bottomItems.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center min-w-16 h-12 rounded-xl transition-all ${
                    isActive
                      ? 'text-primary scale-105'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`
                }
              >
                <Icon className="w-6 h-6" />
                <span className="font-label-sm text-[11px] mt-1 font-medium">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
