import type { Ref } from 'react';

import { STOREFRONT_BUSINESS as B, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontHours } from '../storefront.types';
import { describeStatus } from '../storefront.utils';
import { CookieArt } from './CookieArt';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';
import { InstagramGlyph, TikTokGlyph } from './SocialIcons';

const MENU_ANCHOR = '#menu';

const SOCIAL_LINK_CLASS =
  'rounded-full p-2.5 text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-container';

interface StorefrontHeroProps {
  hours: StorefrontHours | null;
  /** Lets the page know when the hero leaves the screen. */
  heroRef?: Ref<HTMLElement>;
}

/** Berry hero: the slogan, whether the shop is open and the order button. */
export function StorefrontHero({ hours, heroRef }: Readonly<StorefrontHeroProps>) {
  return (
    <header ref={heroRef} className="pt-safe relative overflow-hidden bg-primary text-white">
      {/* Soft light behind the cookie, in the brand's pink */}
      <div
        className="pointer-events-none absolute -right-32 -top-24 h-[28rem] w-[28rem] rounded-full bg-primary-container/45 blur-3xl"
        aria-hidden="true"
      />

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

      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 pb-24 pt-12 sm:px-8 md:grid-cols-[1.25fr_1fr] md:pb-32 md:pt-16">
        <div className="relative z-10">
          <h1 className="max-w-[11ch] font-treat text-[clamp(3.25rem,12vw,6.75rem)] leading-[0.92] text-white drop-shadow-[0_4px_0_rgba(74,29,26,0.25)]">
            {B.slogan}
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/85">{B.tagline}</p>

          {hours && (
            <p className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-berry-ink/30 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm">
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

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <OrderOnWhatsAppLink />
            <a
              href={MENU_ANCHOR}
              className="inline-flex h-13 items-center rounded-full border-2 border-white/60 px-6 text-base font-bold text-white transition-colors hover:bg-white hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-secondary-container"
            >
              {M.seeMenu}
            </a>
          </div>
        </div>

        <CookieArt className="pointer-events-none absolute -right-24 top-4 w-72 rotate-12 drop-shadow-[0_24px_30px_rgba(74,29,26,0.35)] sm:-right-10 sm:w-80 md:static md:ml-auto md:w-full md:max-w-sm md:rotate-6" />
      </div>
    </header>
  );
}
