import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  HERO_ORDER_ID,
  STOREFRONT_ANCHORS as A,
  STOREFRONT_BUSINESS as B,
  STOREFRONT_LOGO_ID,
  STOREFRONT_MESSAGES as M,
} from '../storefront.constants';
import { useIsOnScreen } from '../storefront.hooks';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';
import { InstagramGlyph, TikTokGlyph } from './SocialIcons';

const NAV_ITEMS = [
  { href: `#${A.howTo}`, label: M.navLinks.howTo },
  { href: `#${A.menu}`, label: M.navLinks.menu },
  { href: `#${A.fortune}`, label: M.navLinks.fortune },
  { href: `#${A.combos}`, label: M.navLinks.combos },
  { href: `#${A.visit}`, label: M.navLinks.visit },
] as const;

const ICON_BUTTON =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-berry-ink transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40';

/**
 * A slim bar fixed at the top. Over the hero it is only the menu button; once the big wordmark
 * scrolls away it turns cream with a small wordmark, and once the hero's order button is gone it
 * adds a compact one, so the page never shows two. The menu drops down from the bar; Escape, a
 * link or a tap outside close it.
 */
export function StorefrontTopBar() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const compact = !useIsOnScreen(STOREFRONT_LOGO_ID);
  const showOrder = !useIsOnScreen(HERO_ORDER_ID);
  const solid = compact || open;

  useEffect(() => {
    if (!open) return undefined;
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="pt-safe fixed inset-x-0 top-0 z-40">
      {open && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 -z-10 cursor-default bg-berry-ink/20"
        />
      )}

      <div
        className={`transition-colors duration-300 ${
          solid ? 'bg-cream/95 shadow-[0_1px_0_0_rgba(74,29,26,0.08)] backdrop-blur' : ''
        }`}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:px-6">
          <a
            href="#top"
            tabIndex={compact ? undefined : -1}
            aria-hidden={!compact || undefined}
            className={`rounded-full px-2 font-treat text-2xl font-bold leading-none text-primary-container transition-opacity duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${
              compact ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {B.logoText}
          </a>

          <div className="ml-auto flex items-center gap-1.5">
            {showOrder && <OrderOnWhatsAppLink size="mini" className="motion-loop animate-pop" />}
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={open}
              aria-controls="storefront-sections"
              aria-label={open ? M.closeNav : M.openNav}
              onClick={() => setOpen((value) => !value)}
              className={ICON_BUTTON}
            >
              {open ? (
                <X className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div
          id="storefront-sections"
          ref={panelRef}
          inert={!open}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <nav aria-label={M.pageNav} className="mx-auto max-w-6xl px-6 pb-2 pt-1">
              <ul>
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-xl py-2.5 font-treat text-xl text-berry-ink transition-colors hover:text-primary focus-visible:text-primary focus-visible:outline-none"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mx-auto flex max-w-6xl gap-1 border-t border-strawberry px-4 pb-4 pt-2">
              <a
                href={B.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={M.instagram}
                className={ICON_BUTTON}
              >
                <InstagramGlyph className="h-5 w-5" />
              </a>
              <a
                href={B.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={M.tiktok}
                className={ICON_BUTTON}
              >
                <TikTokGlyph className="h-5 w-5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
