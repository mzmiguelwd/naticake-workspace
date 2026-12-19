import { LayoutList, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  HERO_ORDER_ID,
  STOREFRONT_ANCHORS as A,
  STOREFRONT_BUSINESS as B,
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

const SOCIAL_CLASS =
  'rounded-full p-2.5 text-primary transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

/**
 * A dock floating at the bottom, within reach of the thumb: the sections (they unfold upward
 * like a stack of cards) and the order button. Escape, a link or a tap outside close them.
 * The order button appears only once the hero's scrolls away, so the page never shows two.
 */
export function StorefrontDock() {
  const [open, setOpen] = useState(false);
  const showOrder = !useIsOnScreen(HERO_ORDER_ID);
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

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
    <div className="pb-safe fixed inset-x-0 bottom-0 z-40 px-3">
      {open && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 -z-10 cursor-default bg-berry-ink/25"
        />
      )}

      <div className="relative mx-auto mb-3 max-w-md">
        <div
          id="storefront-sections"
          ref={panelRef}
          inert={!open}
          className={`absolute inset-x-0 bottom-[calc(100%+0.75rem)] origin-bottom rounded-[1.75rem] bg-cream p-3 shadow-[0_5px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
            open ? 'scale-100 opacity-100' : 'pointer-events-none translate-y-3 scale-95 opacity-0'
          }`}
        >
          <nav aria-label={M.pageNav}>
            <ul>
              {NAV_ITEMS.map((item, index) => (
                <li
                  key={item.href}
                  className="transition-all duration-300 motion-reduce:transition-none"
                  style={{
                    transitionDelay: open ? `${60 + (NAV_ITEMS.length - index) * 40}ms` : '0ms',
                    opacity: open ? 1 : 0,
                    transform: open ? 'none' : 'translateY(8px)',
                  }}
                >
                  <a
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-2xl px-4 py-2.5 font-treat text-xl text-berry-ink transition-colors hover:bg-blush hover:text-primary focus-visible:bg-blush focus-visible:outline-none"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-1 flex gap-1 border-t-2 border-dashed border-strawberry px-2 pt-2">
            <a
              href={B.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={M.instagram}
              className={SOCIAL_CLASS}
            >
              <InstagramGlyph className="h-5 w-5" />
            </a>
            <a
              href={B.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={M.tiktok}
              className={SOCIAL_CLASS}
            >
              <TikTokGlyph className="h-5 w-5" />
            </a>
          </div>
        </div>

        <div
          className={`mx-auto flex items-center gap-2 rounded-full bg-cream/95 p-1.5 ${showOrder ? 'w-full' : 'w-fit'} shadow-[0_5px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink backdrop-blur`}
        >
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="storefront-sections"
            aria-label={open ? M.closeNav : M.openNav}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.95rem] font-bold text-berry-ink transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <LayoutList className="h-5 w-5" aria-hidden="true" />
            )}
            <span aria-hidden="true">{M.sections}</span>
          </button>
          {showOrder && (
            <OrderOnWhatsAppLink
              size="compact"
              className="motion-loop min-w-0 flex-1 animate-pop"
            />
          )}
        </div>
      </div>
    </div>
  );
}
