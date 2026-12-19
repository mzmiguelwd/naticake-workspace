import { type CSSProperties, useRef } from 'react';

import { useScrollParallax } from '../storefront.hooks';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';

/** The two smaller photos sit on the lower corners of the big one, like a cloud. */
const SIDE_SLOTS = [
  { className: 'left-0 bottom-[4%] w-[34%]', tilt: '-3deg', delay: '0.45s' },
  { className: 'right-0 bottom-[7%] w-[31%]', tilt: '3deg', delay: '0.7s' },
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
        className="absolute inset-x-[16%] top-0 aspect-square"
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

      {main && (
        <p className="motion-loop absolute -bottom-[4%] right-0 z-20 animate-drop [animation-delay:0.95s]">
          <span className="flex -rotate-6 flex-col items-center rounded-xl bg-white px-3 py-1 text-berry-ink shadow-[0_3px_0_0_rgba(74,29,26,0.9)] ring-[1.5px] ring-berry-ink md:px-4 md:py-1.5">
            <span className="max-w-[8rem] truncate text-[0.7rem] font-semibold md:text-xs">
              {main.name}
            </span>
            <span className="font-treat text-base font-bold tabular-nums text-primary md:text-xl">
              {formatPrice(main.price)}
            </span>
          </span>
        </p>
      )}
    </div>
  );
}
