import type { CSSProperties, Ref } from 'react';

import {
  STOREFRONT_ANCHORS as A,
  STOREFRONT_BUSINESS as B,
  STOREFRONT_MESSAGES as M,
} from '../storefront.constants';
import type { StorefrontHours, StorefrontProduct } from '../storefront.types';
import { describeStatus } from '../storefront.utils';
import { HeroShowcase } from './HeroShowcase';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';

const WATERMARK_ROWS = 4;

interface StorefrontHeroProps {
  hours: StorefrontHours | null;
  /** Products with a photo: the first one on the doily, two more floating. */
  featured: StorefrontProduct[];
  /** Lets the page know when the hero leaves the screen. */
  heroRef?: Ref<HTMLElement>;
}

/**
 * Blush hero: the name written big behind the cookie like a wrapping paper pattern, the
 * slogan, whether the shop is open and the order button. It ends in a peak with the badge.
 */
export function StorefrontHero({ hours, featured, heroRef }: Readonly<StorefrontHeroProps>) {
  return (
    <section
      ref={heroRef}
      id="top"
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-blush bg-[radial-gradient(70%_45%_at_50%_30%,#fffaf7_0%,transparent_70%)]"
    >
      {/* Wrapping-paper watermark: rows of the name drifting in opposite directions. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -rotate-12 select-none"
      >
        {Array.from({ length: WATERMARK_ROWS }, (_, row) => (
          <div
            key={row}
            className="motion-loop flex w-max animate-marquee whitespace-nowrap font-treat text-[clamp(5rem,22vw,11rem)] leading-[1.05] text-white/60"
            style={
              {
                marginLeft: row % 2 ? '-30%' : '-10%',
                animationDuration: `${60 + row * 12}s`,
                animationDirection: row % 2 ? 'reverse' : 'normal',
              } as CSSProperties
            }
          >
            {Array.from({ length: 4 }, (_, copy) => (
              <span key={copy} className="pr-10">
                {B.name.toLowerCase()}
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 pb-28 pt-6 sm:px-8 md:grid-cols-[1fr_1.05fr] md:gap-12 md:pb-36 md:pt-12">
        <div className="order-2 text-center md:order-1 md:text-left">
          {hours && (
            <p className="inline-flex items-center gap-2.5 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-berry-ink shadow-sm ring-1 ring-strawberry">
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
            className="mx-auto mt-5 max-w-[11ch] font-treat text-[clamp(2.9rem,12vw,5.6rem)] leading-[1.06] text-berry-ink [text-shadow:0_4px_0_#ffc8c0] md:mx-0"
          >
            {B.slogan}
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-lg leading-relaxed text-berry-ink/80 md:mx-0">
            {B.tagline}
          </p>

          <div className="mt-7 flex flex-col items-center gap-4 sm:flex-row sm:justify-center md:justify-start">
            <OrderOnWhatsAppLink />
            <a
              href={`#${A.menu}`}
              className="rounded-full px-3 py-2 text-base font-bold text-primary underline decoration-strawberry decoration-[3px] underline-offset-[6px] transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              {M.seeMenu}
            </a>
          </div>
        </div>

        <div className="order-1 md:order-2">
          <HeroShowcase products={featured} />
        </div>
      </div>

      {/* The peak into the next section, with the badge sitting on top. */}
      <svg
        viewBox="0 0 400 60"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        className="absolute inset-x-0 bottom-0 h-16 w-full text-strawberry sm:h-20"
      >
        <path fill="currentColor" d="M0 60 200 4 400 60Z" />
      </svg>
      <span
        aria-hidden="true"
        className="motion-loop absolute bottom-6 left-1/2 flex h-16 w-16 -translate-x-1/2 animate-bob items-center justify-center rounded-full bg-primary font-treat text-3xl text-white shadow-[0_10px_20px_-8px_rgba(74,29,26,0.6)] ring-4 ring-white sm:bottom-9"
        style={{ '--tilt': '-6deg' } as CSSProperties}
      >
        n
      </span>
    </section>
  );
}
