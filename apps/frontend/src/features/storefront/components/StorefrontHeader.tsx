import { Menu, ShoppingBag, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  STOREFRONT_ANCHORS as A,
  STOREFRONT_BUSINESS as B,
  STOREFRONT_MESSAGES as M,
} from '../storefront.constants';
import { whatsappOrderUrl } from '../storefront.utils';
import { InstagramGlyph, TikTokGlyph } from './SocialIcons';

const NAV_ITEMS = [
  { href: `#${A.howTo}`, label: M.navLinks.howTo },
  { href: `#${A.menu}`, label: M.navLinks.menu },
  { href: `#${A.fortune}`, label: M.navLinks.fortune },
  { href: `#${A.combos}`, label: M.navLinks.combos },
  { href: `#${A.visit}`, label: M.navLinks.visit },
] as const;

const ROUND_BUTTON =
  'inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-white text-berry-ink shadow-[0_4px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 active:translate-y-0.5 active:shadow-none';

/**
 * Sticky striped awning, like the kiosk's canopy: the sections menu, the shop sign in the
 * middle and the order button. The menu drops down and closes with Escape, a link or a tap
 * outside.
 */
export function StorefrontHeader() {
  const [open, setOpen] = useState(false);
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
    <header className="pt-safe sticky top-0 z-40">
      <div className="drop-shadow-[0_6px_6px_rgba(74,29,26,0.18)]">
        <div className="awning mx-auto flex h-[4.6rem] items-start justify-between px-4 pt-3 sm:px-8">
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="storefront-nav"
            aria-label={open ? M.closeNav : M.openNav}
            onClick={() => setOpen((value) => !value)}
            className={`${ROUND_BUTTON} w-11`}
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <a
            href="#top"
            className="rounded-full bg-white px-5 pb-1.5 pt-1 font-treat text-[1.7rem] leading-none text-primary shadow-[0_4px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink transition-transform hover:-rotate-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
          >
            {B.name.toLowerCase()}
          </a>

          <a
            href={whatsappOrderUrl()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={M.orderOnWhatsApp}
            className={`${ROUND_BUTTON} px-3 sm:px-4`}
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <span className="hidden text-sm font-bold sm:inline">{M.orderShort}</span>
          </a>
        </div>
      </div>

      {/* Tap outside to close */}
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
        id="storefront-nav"
        ref={panelRef}
        inert={!open}
        className={`absolute inset-x-3 top-[calc(100%-0.5rem)] origin-top rounded-[2rem] bg-cream p-3 shadow-[0_24px_50px_-20px_rgba(74,29,26,0.5)] ring-2 ring-berry-ink transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none sm:inset-x-auto sm:left-8 sm:w-80 ${
          open ? 'scale-100 opacity-100' : 'pointer-events-none -translate-y-2 scale-95 opacity-0'
        }`}
      >
        <nav aria-label={M.pageNav}>
          <ul>
            {NAV_ITEMS.map((item, index) => (
              <li
                key={item.href}
                className="transition-all duration-300 motion-reduce:transition-none"
                style={{
                  transitionDelay: open ? `${80 + index * 50}ms` : '0ms',
                  opacity: open ? 1 : 0,
                  transform: open ? 'none' : 'translateX(-8px)',
                }}
              >
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-2xl px-4 py-3 font-treat text-2xl text-berry-ink transition-colors hover:bg-blush hover:text-primary focus-visible:bg-blush focus-visible:outline-none"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-2 flex gap-2 border-t border-dashed border-strawberry px-2 pt-3">
          <a
            href={B.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={M.instagram}
            className="rounded-full p-2.5 text-primary transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <InstagramGlyph className="h-5 w-5" />
          </a>
          <a
            href={B.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={M.tiktok}
            className="rounded-full p-2.5 text-primary transition-colors hover:bg-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <TikTokGlyph className="h-5 w-5" />
          </a>
        </div>
      </div>
    </header>
  );
}
