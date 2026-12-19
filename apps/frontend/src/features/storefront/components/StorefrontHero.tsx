import {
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
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-14 pt-4 sm:px-8 md:grid-cols-[1fr_1.05fr] md:gap-12 md:pb-20 md:pt-10">
        <div className="order-2 text-center md:order-1 md:text-left">
          {hours && (
            <p className="inline-flex items-center gap-2.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-berry-ink ring-1 ring-berry-ink/70">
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
            className="mx-auto mt-5 max-w-[11ch] font-treat text-[clamp(2.5rem,10.5vw,5.2rem)] leading-[1.08] font-bold text-berry-ink [text-shadow:0_2px_0_rgb(255_255_255_/_0.9)] md:mx-0"
          >
            {B.slogan}
          </h1>
          <p className="mx-auto mt-4 inline-block rounded-full bg-white px-4 py-1 text-base text-berry-ink/85 ring-1 ring-strawberry md:mx-0">
            {B.tagline}
          </p>

          <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:justify-center md:justify-start">
            <OrderOnWhatsAppLink className="w-full max-w-[20rem] sm:w-auto" />
            <a
              href={`#${A.menu}`}
              className="rounded-full px-2 py-1 text-base font-bold text-berry-ink underline decoration-primary-container decoration-2 underline-offset-[6px] transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              {M.seeMenu}
            </a>
          </div>

          <ul className="mt-5 flex items-center justify-center gap-5 text-sm font-medium text-berry-ink md:justify-start">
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
