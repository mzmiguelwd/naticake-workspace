import { STOREFRONT_BUSINESS as B, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontHours } from '../storefront.types';
import { describeStatus } from '../storefront.utils';
import { CookieArt } from './CookieArt';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';
import { InstagramGlyph, TikTokGlyph } from './SocialIcons';

const MENU_ANCHOR = '#menu';

/** Chocolate hero: the slogan, whether the shop is open and the order button. */
export function StorefrontHero({ hours }: Readonly<{ hours: StorefrontHours | null }>) {
  return (
    <header className="pt-safe relative overflow-hidden bg-choco text-milk">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 pt-5 sm:px-8">
        <span className="font-treat text-2xl text-caramel">{B.name}</span>
        <nav aria-label={M.followUs} className="flex items-center gap-1">
          <a
            href={B.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={M.instagram}
            className="rounded-full p-2.5 text-milk/80 transition-colors hover:bg-milk/10 hover:text-milk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
          >
            <InstagramGlyph className="h-5 w-5" />
          </a>
          <a
            href={B.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={M.tiktok}
            className="rounded-full p-2.5 text-milk/80 transition-colors hover:bg-milk/10 hover:text-milk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
          >
            <TikTokGlyph className="h-5 w-5" />
          </a>
        </nav>
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 pb-24 pt-12 sm:px-8 md:grid-cols-[1.25fr_1fr] md:pb-32 md:pt-16">
        <div className="relative z-10">
          <h1 className="max-w-[11ch] font-treat text-[clamp(3.25rem,12vw,6.75rem)] leading-[0.92] text-milk">
            {B.slogan}
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-milk/80">{B.tagline}</p>

          {hours && (
            <p className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-cocoa/70 px-4 py-2 text-sm font-semibold text-milk">
              <span
                className={`h-2.5 w-2.5 rounded-full ${hours.isOpenNow ? 'bg-tertiary-container' : 'bg-caramel'}`}
                aria-hidden="true"
              />
              {describeStatus(hours)}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <OrderOnWhatsAppLink />
            <a
              href={MENU_ANCHOR}
              className="inline-flex h-13 items-center rounded-full border-2 border-caramel/70 px-6 text-base font-bold text-caramel transition-colors hover:bg-caramel hover:text-choco focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-caramel/50"
            >
              {M.seeMenu}
            </a>
          </div>
        </div>

        <CookieArt className="pointer-events-none absolute -right-24 top-4 w-72 rotate-12 opacity-90 sm:-right-10 sm:w-80 md:static md:ml-auto md:w-full md:max-w-sm md:rotate-6" />
      </div>
    </header>
  );
}
