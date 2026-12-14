import type { Ref } from 'react';

import {
  STOREFRONT_ANCHORS as A,
  STOREFRONT_BUSINESS as B,
  STOREFRONT_MESSAGES as M,
} from '../storefront.constants';
import type { StorefrontHours, StorefrontProduct } from '../storefront.types';
import { describeStatus } from '../storefront.utils';
import { HeroShowcase } from './HeroShowcase';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';

interface StorefrontHeroProps {
  hours: StorefrontHours | null;
  /** Products with a photo: the first one on the doily, two more on the plate. */
  featured: StorefrontProduct[];
  /** Lets the page know when the hero leaves the screen. */
  heroRef?: Ref<HTMLElement>;
}

/** On a pink gingham tablecloth: the cake stand, the slogan, open or closed, and the order button. */
export function StorefrontHero({ hours, featured, heroRef }: Readonly<StorefrontHeroProps>) {
  return (
    <section ref={heroRef} id="top" aria-labelledby="hero-title" className="gingham relative">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-14 pt-8 sm:px-8 md:grid-cols-[1fr_1.05fr] md:gap-12 md:pb-20 md:pt-14">
        <div className="order-2 text-center md:order-1 md:text-left">
          {hours && (
            <p className="inline-flex items-center gap-2.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-berry-ink ring-2 ring-berry-ink">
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
            className="mx-auto mt-5 max-w-[11ch] font-treat text-[clamp(2.9rem,12vw,5.6rem)] leading-[1.06] text-berry-ink [text-shadow:3px_3px_0_#fff] md:mx-0"
          >
            {B.slogan}
          </h1>
          <p className="mx-auto mt-4 inline-block rounded-full bg-cream/90 px-4 py-1 text-lg text-berry-ink/85 md:mx-0">
            {B.tagline}
          </p>

          <div className="mt-7 flex flex-col items-center gap-4 sm:flex-row sm:justify-center md:justify-start">
            <OrderOnWhatsAppLink />
            <a
              href={`#${A.menu}`}
              className="rounded-full bg-cream/90 px-4 py-2 text-base font-bold text-primary underline decoration-strawberry decoration-[3px] underline-offset-[6px] transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              {M.seeMenu}
            </a>
          </div>
        </div>

        <div className="order-1 md:order-2">
          <HeroShowcase products={featured} />
        </div>
      </div>
    </section>
  );
}
