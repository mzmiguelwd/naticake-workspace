import { LogOut, Store, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { STOREFRONT_ROUTE } from '../../features/storefront/storefront.constants';
import type { NavGroup } from '../../routes/navigation';
import { LAYOUT_MESSAGES as M } from './layout.messages';
import { NAV_ICONS } from './nav-icons';

interface AppDrawerProps {
  isOpen: boolean;
  groups: NavGroup[];
  isLoggingOut: boolean;
  onClose: () => void;
  onLogout: () => void;
}

/** Side menu with the secondary screens, grouped, and the logout button. */
export function AppDrawer({
  isOpen,
  groups,
  isLoggingOut,
  onClose,
  onLogout,
}: Readonly<AppDrawerProps>) {
  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label={M.closeMenu}
          onClick={onClose}
          className="fixed inset-0 z-60 cursor-default bg-black/20 backdrop-blur-sm transition-opacity"
        />
      )}

      <aside
        aria-label={M.menuLabel}
        // inert, not aria-hidden: a closed drawer also drops the focus of the link that closed it,
        // so nothing focused is ever hidden from screen readers.
        inert={!isOpen}
        className={`pt-safe pb-safe fixed left-0 top-0 z-70 flex h-dvh w-72 transform flex-col bg-surface shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-surface-variant/30 px-4">
          <span className="font-display text-lg font-bold tracking-tight text-on-surface">
            {M.menuTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={M.closeMenu}
            className="-mr-2 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high/70 hover:text-on-surface"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label={M.secondaryNav}
          className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-4"
        >
          {groups.map((group, groupIndex) => (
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
                  const Icon = NAV_ICONS[item.icon];
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onClose}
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

          <div className="mt-auto flex flex-col gap-1 border-t border-surface-variant/30 pt-4">
            <NavLink
              to={STOREFRONT_ROUTE}
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high/70 hover:text-on-surface"
            >
              <Store className="h-5 w-5 shrink-0" aria-hidden="true" />
              {M.storefront}
            </NavLink>
            <button
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
              aria-busy={isLoggingOut}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-error transition-colors hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
              {isLoggingOut ? M.loggingOut : M.logout}
            </button>
          </div>
        </nav>
      </aside>
    </>
  );
}
