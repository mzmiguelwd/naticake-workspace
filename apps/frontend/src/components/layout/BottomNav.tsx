import { NavLink } from 'react-router-dom';

import type { NavItem } from '../../routes/navigation';
import { LAYOUT_MESSAGES as M } from './layout.messages';
import { NAV_ICONS } from './nav-icons';

interface BottomNavProps {
  items: NavItem[];
  /** Customers waiting for a person: shown as a badge on Chats. */
  waitingChats: number;
}

/** Fixed bottom navigation with the role's main screens. */
export function BottomNav({ items, waitingChats }: Readonly<BottomNavProps>) {
  return (
    <nav
      aria-label={M.primaryNav}
      className="pb-safe fixed bottom-0 z-40 w-full border-t border-surface-variant/20 bg-surface-container-lowest/95 shadow-[0_-4px_24px_rgba(0,0,0,0.04)] backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
        {items.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          const showBadge = item.icon === 'chats' && waitingChats > 0;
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
                {showBadge && (
                  <span className="absolute -right-2.5 -top-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-surface-container-lowest">
                    {waitingChats}
                  </span>
                )}
              </span>
              <span className="mt-1 text-[11px] font-medium">
                {item.label}
                {showBadge && <span className="sr-only">{M.waitingChats(waitingChats)}</span>}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
