import { Menu } from 'lucide-react';
import { Link } from 'react-router-dom';

import { getInitials } from '../../utils/text';
import { LAYOUT_MESSAGES as M } from './layout.messages';

interface AppHeaderProps {
  homePath: string;
  userName: string;
  isOnline: boolean;
  isMenuOpen: boolean;
  onOpenMenu: () => void;
}

/** Fixed top bar: menu button, brand (to the home screen) and the profile avatar. */
export function AppHeader({
  homePath,
  userName,
  isOnline,
  isMenuOpen,
  onOpenMenu,
}: Readonly<AppHeaderProps>) {
  return (
    <header className="pt-safe fixed top-0 z-50 w-full border-b border-surface-variant/10 bg-surface/90 shadow-[0_1px_6px_rgba(0,0,0,0.015)] backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between px-4">
        <div className="flex flex-1 justify-start">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={M.openMenu}
            aria-expanded={isMenuOpen}
            className="-ml-2 rounded-full p-2 text-on-surface-variant transition-all hover:bg-surface-container-high/70 hover:text-on-surface active:scale-95"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex select-none items-center justify-center">
          <Link
            to={homePath}
            aria-label={M.goHome}
            className="font-display text-xl font-bold leading-none tracking-tight text-primary transition-opacity hover:opacity-80 active:scale-95"
          >
            {M.brand}
          </Link>
        </div>

        <div className="flex flex-1 justify-end">
          <Link
            to="/profile"
            aria-label={M.goProfile}
            className="relative rounded-full transition-all hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-95"
          >
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-primary-container text-xs font-bold text-white shadow-sm"
            >
              {getInitials(userName)}
            </div>
            {isOnline && (
              <span
                aria-label={M.online}
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-tertiary"
              />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
