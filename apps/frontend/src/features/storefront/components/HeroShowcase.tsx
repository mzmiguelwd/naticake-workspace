import { useRef } from 'react';

import { useScrollParallax } from '../storefront.hooks';
import type { HeroPhoto } from '../storefront.types';
import { CookieArt } from './CookieArt';

/**
 * The two smaller photos sit low on each side of the big one, so the three read as one cloud
 * shape. They are close to symmetric, just a touch different in size and height.
 */
const SIDE_SLOTS = [
  { className: 'left-0 bottom-[3%] w-[39%]', delay: '0.45s' },
  { className: 'right-0 bottom-[6%] w-[36%]', delay: '0.7s' },
] as const;

/** A thin cream seam is all that separates the photos: no rims or shadows, like the mockup. */
const PHOTO = 'overflow-hidden rounded-full bg-blush';

/**
 * "Caigamos en la tentación", literally: on load the cookies fall into a photo collage, the big
 * one first. Without a main photo, the illustrated cookie takes its place.
 */
export function HeroShowcase({ photos }: Readonly<{ photos: (HeroPhoto | null)[] }>) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollParallax(ref);
  const [main, ...sides] = photos;

  return (
    <div
      ref={ref}
      className="relative mx-auto aspect-[1/0.86] w-[min(72vw,18rem)] md:w-[min(42vw,27rem)]"
    >
      <div
        className="absolute inset-x-[9%] top-0 aspect-square"
        style={{ transform: 'translateY(calc(var(--scroll-y, 0) * 0.06px))' }}
      >
        <div className={`motion-loop h-full w-full animate-drop [animation-delay:0.15s] ${PHOTO}`}>
          {main ? (
            <img
              src={main.src}
              alt={main.alt}
              fetchPriority="high"
              className="h-full w-full scale-105 object-cover"
            />
          ) : (
            <CookieArt className="h-full w-full p-8" />
          )}
        </div>
      </div>

      {SIDE_SLOTS.map((slot, index) => {
        const photo = sides[index];
        if (!photo) return null;
        return (
          <div
            key={slot.className}
            className={`motion-loop absolute z-10 animate-drop ${slot.className}`}
            style={{ animationDelay: slot.delay }}
          >
            <div
              className={`motion-loop aspect-square animate-float border-[3px] border-cream ${PHOTO}`}
              style={{ animationDelay: `-${index * 3}s` }}
            >
              <img src={photo.src} alt={photo.alt} className="h-full w-full object-cover" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
