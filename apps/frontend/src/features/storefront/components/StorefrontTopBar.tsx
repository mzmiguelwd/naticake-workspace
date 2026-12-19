import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { lockBodyScroll } from '../../../lib/scroll-lock';
import {
  STOREFRONT_ANCHORS as A,
  STOREFRONT_BUSINESS as B,
  STOREFRONT_LOGO_ID,
  STOREFRONT_MESSAGES as M,
} from '../storefront.constants';
import { useIsOnScreen } from '../storefront.hooks';
import type { StorefrontPage } from '../storefront.types';
import { pageSocials } from '../storefront.utils';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';
import { SOCIAL_GLYPHS } from './SocialIcons';

const NAV_ITEMS = [
  { href: `#${A.howTo}`, label: M.navLinks.howTo },
  { href: `#${A.menu}`, label: M.navLinks.menu },
  { href: `#${A.fortune}`, label: M.navLinks.fortune },
  { href: `#${A.combos}`, label: M.navLinks.combos },
  { href: `#${A.visit}`, label: M.navLinks.visit },
] as const;

const ICON_BUTTON =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-berry-ink transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40';

/** Every change of the bar and its menu uses the same slow, gentle timing. */
const EASE = 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

/** Each link of the open menu fades in a beat after the one above it. */
const LINK_STAGGER_MS = 45;

/**
 * A slim bar fixed at the top. Over the hero it is only the menu button; once the big wordmark
 * scrolls away it turns cream with a small wordmark. The menu fades down from the bar with the
 * sections, the order button and the socials, and the page underneath stays still while it is
 * open. Escape, a link or a tap outside close it.
 */
export function StorefrontTopBar({ page }: Readonly<{ page: StorefrontPage }>) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const compact = !useIsOnScreen(STOREFRONT_LOGO_ID);
  const solid = compact || open;

  useEffect(() => {
    if (!open) return undefined;
    // preventScroll: focusing must not nudge the panel while it animates in.
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey);
    // The page stays still while the menu is open, like behind a dialog.
    const releaseScroll = lockBodyScroll();

    return () => {
      document.removeEventListener('keydown', onKey);
      releaseScroll();
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    // The bar and the open menu are one cream sheet: same color, no line between them, and the
    // dimmed page starts below the bar, so its strip never flashes while the menu opens.
    <div
      className={`pt-safe fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow] ${EASE} ${
        solid ? 'bg-cream' : 'bg-cream/0'
      } ${compact && !open ? 'shadow-[0_1px_0_0_rgba(74,29,26,0.08)]' : ''}`}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={close}
        className={`fixed inset-x-0 bottom-0 top-[calc(3.5rem+env(safe-area-inset-top))] -z-10 cursor-default bg-berry-ink/20 transition-opacity ${EASE} ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div className="relative">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:px-6">
          <a
            href="#top"
            onClick={close}
            tabIndex={compact ? undefined : -1}
            aria-hidden={!compact || undefined}
            className={`rounded-full px-2 font-treat text-2xl font-bold leading-none text-primary-container transition-opacity ${EASE} focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${
              compact ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {B.logoText}
          </a>

          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="storefront-sections"
            aria-label={open ? M.closeNav : M.openNav}
            onClick={() => setOpen((value) => !value)}
            className={`ml-auto ${ICON_BUTTON}`}
          >
            <span className="relative h-6 w-6" aria-hidden="true">
              <Menu
                className={`absolute inset-0 h-6 w-6 transition-[opacity,transform] ${EASE} ${
                  open ? 'rotate-90 opacity-0' : 'opacity-100'
                }`}
              />
              <X
                className={`absolute inset-0 h-6 w-6 transition-[opacity,transform] ${EASE} ${
                  open ? 'opacity-100' : '-rotate-90 opacity-0'
                }`}
              />
            </span>
          </button>
        </div>

        <div
          id="storefront-sections"
          ref={panelRef}
          inert={!open}
          // The sheet unrolls downward from the bar (clip-path) while it fades in; the negative
          // bottom inset when open leaves room for its shadow.
          className={`absolute inset-x-0 top-full rounded-b-[2rem] bg-cream shadow-[0_18px_30px_-18px_rgba(74,29,26,0.35)] transition-[opacity,transform,clip-path] ${EASE} ${
            open
              ? 'translate-y-0 opacity-100 [clip-path:inset(0_0_-3rem_0)]'
              : 'pointer-events-none -translate-y-1 opacity-0 [clip-path:inset(0_0_100%_0)]'
          }`}
        >
          <nav aria-label={M.pageNav} className="mx-auto max-w-6xl px-6 pt-2">
            <ul>
              {NAV_ITEMS.map((item, index) => (
                <li
                  key={item.href}
                  className={`transition-[opacity,transform] ${EASE} ${
                    open ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'
                  }`}
                  style={{ transitionDelay: open ? `${(index + 1) * LINK_STAGGER_MS}ms` : '0ms' }}
                >
                  <a
                    href={item.href}
                    onClick={close}
                    className="block rounded-xl py-2.5 font-treat text-xl text-berry-ink transition-colors hover:text-primary focus-visible:text-primary focus-visible:outline-none"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 border-t border-strawberry px-6 pb-6 pt-5">
            <OrderOnWhatsAppLink className="w-full max-w-[17.5rem]" />
            <div className="flex gap-1">
              {pageSocials(page).map((social) => {
                const Glyph = SOCIAL_GLYPHS[social.network];
                return (
                  <a
                    key={social.network}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={M[social.network]}
                    className={ICON_BUTTON}
                  >
                    <Glyph className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
