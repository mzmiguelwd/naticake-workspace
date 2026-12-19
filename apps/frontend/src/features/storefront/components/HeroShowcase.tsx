import { type CSSProperties, useRef } from 'react';

import { useScrollParallax } from '../storefront.hooks';
import type { StorefrontProduct } from '../storefront.types';
import { CookieArt } from './CookieArt';

/** The two smaller photos hug the big one at slightly different sizes and heights, like a cloud. */
const SIDE_SLOTS = [
  { className: 'left-[6%] bottom-[3%] w-[37%]', tilt: '-3deg', delay: '0.45s' },
  { className: 'right-[7%] bottom-[14%] w-[29%]', tilt: '3deg', delay: '0.7s' },
] as const;

/** A cream rim separates overlapping photos; one soft shadow keeps the group light. */
const PHOTO = 'overflow-hidden rounded-full border-4 border-cream bg-blush';
const SHADOW = 'shadow-[0_10px_24px_-10px_rgba(74,29,26,0.35)]';

/**
 * "Caigamos en la tentación", literally: on load the featured cookies fall into a photo collage,
 * the big one first. Without photos, the illustrated cookie takes its place.
 */
export function HeroShowcase({ products }: Readonly<{ products: StorefrontProduct[] }>) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollParallax(ref);
  const [main, ...others] = products;

  return (
    <div
      ref={ref}
      className="relative mx-auto aspect-[1/0.84] w-[min(72vw,18rem)] md:w-[min(42vw,27rem)]"
    >
      <div
        className="absolute inset-x-[20%] top-0 aspect-square"
        style={{ transform: 'translateY(calc(var(--scroll-y, 0) * 0.06px))' }}
      >
        <div
          className={`motion-loop h-full w-full animate-drop [animation-delay:0.15s] ${PHOTO} ${SHADOW}`}
        >
          {main?.imageUrl ? (
            <img
              src={main.imageUrl}
              alt={main.name}
              fetchPriority="high"
              className="h-full w-full scale-105 object-cover"
            />
          ) : (
            <CookieArt className="h-full w-full p-8" />
          )}
        </div>
      </div>

      {others.slice(0, SIDE_SLOTS.length).map((product, index) => {
        const slot = SIDE_SLOTS[index]!;
        return (
          <div
            key={product.id}
            className={`motion-loop absolute z-10 animate-drop ${slot.className}`}
            style={{ animationDelay: slot.delay }}
          >
            <div
              className={`motion-loop aspect-square animate-bob ${PHOTO} ${SHADOW}`}
              style={{ '--tilt': slot.tilt, animationDelay: `-${index * 2}s` } as CSSProperties}
            >
              <img
                src={product.imageUrl ?? undefined}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
