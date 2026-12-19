import {
  HERO_ORDER_ID,
  STOREFRONT_ANCHORS as A,
  STOREFRONT_BUSINESS as B,
  STOREFRONT_MESSAGES as M,
} from '../storefront.constants';
import type { StorefrontHours, StorefrontProduct } from '../storefront.types';
import { describeStatus } from '../storefront.utils';
import { HeroShowcase } from './HeroShowcase';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';
import { InstagramGlyph, TikTokGlyph } from './SocialIcons';

interface StorefrontHeroProps {
  hours: StorefrontHours | null;
  /** Products with a photo: the first one on the doily, two more on the plate. */
  featured: StorefrontProduct[];
}

/** Clean, on cream: the photo collage, open or closed, the slogan, the order button and the socials. */
export function StorefrontHero({ hours, featured }: Readonly<StorefrontHeroProps>) {
  return (
    <section id="top" aria-labelledby="hero-title" className="relative">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 pb-16 pt-7 sm:px-8 md:grid-cols-[1fr_1.05fr] md:gap-12 md:pb-20 md:pt-10">
        <div className="order-2 text-center md:order-1 md:text-left">
          {hours && (
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[0.8rem] font-medium md:px-4 md:py-2 md:text-sm text-berry-ink ring-1 ring-berry-ink/70">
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

          <h1
            id="hero-title"
            className="mx-auto mt-6 max-w-[11ch] font-treat text-[2.35rem] leading-[1.1] md:mt-5 md:text-[4.75rem] md:leading-[1.06] font-bold text-berry-ink [text-shadow:0_2px_0_rgb(255_255_255_/_0.9)] md:mx-0"
          >
            {B.slogan}
          </h1>
          <p className="mx-auto mt-4 inline-block rounded-full bg-white px-3.5 py-1 text-sm md:mt-4 md:text-base text-berry-ink/85 ring-1 ring-strawberry md:mx-0">
            {B.tagline}
          </p>

          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center md:justify-start">
            <OrderOnWhatsAppLink id={HERO_ORDER_ID} className="w-full max-w-[17.5rem] sm:w-auto" />
            <a
              href={`#${A.menu}`}
              className="rounded-full px-2 py-1 text-sm font-bold text-berry-ink underline md:text-base decoration-primary-container decoration-2 underline-offset-[6px] transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              {M.seeMenu}
            </a>
          </div>

          <ul className="mt-6 flex items-center justify-center gap-5 text-[0.8rem] font-medium md:text-sm text-berry-ink md:justify-start">
            <li>
              <a
                href={B.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={M.instagram}
                className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
              >
                <InstagramGlyph className="h-4 w-4" />
                {B.instagramHandle}
              </a>
            </li>
            <li>
              <a
                href={B.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={M.tiktok}
                className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
              >
                <TikTokGlyph className="h-4 w-4" />
                {B.tiktokHandle}
              </a>
            </li>
          </ul>
        </div>

        <div className="order-1 md:order-2">
          <HeroShowcase products={featured} />
        </div>
      </div>
    </section>
  );
}
