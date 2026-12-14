import type { Ref } from 'react';

import { STOREFRONT_BUSINESS as B, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontHours, StorefrontProduct } from '../storefront.types';
import { describeStatus } from '../storefront.utils';
import { HeroShowcase } from './HeroShowcase';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';
import { ScallopEdge } from './ScallopEdge';
import { InstagramGlyph, TikTokGlyph } from './SocialIcons';

const MENU_ANCHOR = '#menu';

const SOCIAL_LINK_CLASS =
  'rounded-full p-2.5 text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-container';

interface StorefrontHeroProps {
  hours: StorefrontHours | null;
  /** Products with a photo, shown on the plate. Empty: an illustrated cookie. */
  featured: StorefrontProduct[];
  /** Lets the page know when the hero leaves the screen. */
  heroRef?: Ref<HTMLElement>;
}

/** Berry hero: whether the shop is open, the slogan, real products and the order button. */
export function StorefrontHero({ hours, featured, heroRef }: Readonly<StorefrontHeroProps>) {
  return (
    <>
      <header
        ref={heroRef}
        className="pt-safe relative overflow-hidden bg-primary bg-[radial-gradient(120%_70%_at_90%_0%,var(--color-primary-container)_0%,transparent_60%)] text-white"
      >
        <div className="relative mx-auto flex max-w-6xl items-center justify-between px-5 pt-5 sm:px-8">
          <span className="font-treat text-2xl text-secondary-container">{B.name}</span>
          <nav aria-label={M.followUs} className="flex items-center gap-1">
            <a
              href={B.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={M.instagram}
              className={SOCIAL_LINK_CLASS}
            >
              <InstagramGlyph className="h-5 w-5" />
            </a>
            <a
              href={B.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={M.tiktok}
              className={SOCIAL_LINK_CLASS}
            >
              <TikTokGlyph className="h-5 w-5" />
            </a>
          </nav>
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-12 pt-8 sm:px-8 md:grid-cols-[1.1fr_1fr] md:gap-12 md:pb-20 md:pt-14">
          <div>
            {hours && (
              <p className="inline-flex items-center gap-2.5 rounded-full bg-berry-ink/25 px-4 py-2 text-sm font-semibold text-white">
                <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                  {hours.isOpenNow && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-tertiary-container opacity-60 motion-reduce:animate-none" />
                  )}
                  <span
                    className={`relative inline-flex h-2.5 w-2.5 rounded-full ${hours.isOpenNow ? 'bg-tertiary-container' : 'bg-secondary-container'}`}
                  />
                </span>
                {describeStatus(hours)}
              </p>
            )}

            <h1 className="mt-6 max-w-[10ch] font-treat text-[clamp(3.1rem,13vw,6.5rem)] leading-[1.08] text-white [text-shadow:0_5px_0_rgba(74,29,26,0.28)]">
              {B.slogan}
            </h1>
            <p className="mt-5 max-w-sm text-lg leading-relaxed text-white/85">{B.tagline}</p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <OrderOnWhatsAppLink />
              <a
                href={MENU_ANCHOR}
                className="rounded text-base font-bold text-white underline decoration-secondary-container decoration-2 underline-offset-[6px] transition-colors hover:text-secondary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-container"
              >
                {M.seeMenu}
              </a>
            </div>
          </div>

          <HeroShowcase products={featured} />
        </div>
      </header>
      <ScallopEdge />
    </>
  );
}
