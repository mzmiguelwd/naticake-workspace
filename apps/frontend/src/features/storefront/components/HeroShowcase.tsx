import { type CSSProperties, useRef } from 'react';

import { useScrollParallax } from '../storefront.hooks';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';
import { DoilyFrame } from './DoilyFrame';
import { HeartDoodle, SparkleDoodle } from './Doodles';

/** The small photos float on both sides of the doily, each at its own pace and tilt. */
const SIDE_SLOTS = [
  { className: '-left-2 bottom-[8%] w-[30%]', tilt: '-8deg', delay: '0s' },
  { className: '-right-1 top-[6%] w-[27%]', tilt: '9deg', delay: '-2.2s' },
] as const;

/**
 * The featured cookie on a turning doily, two more as floating stickers, a price tag and
 * a few sparkles. Without photos, the illustrated cookie takes the plate.
 */
export function HeroShowcase({ products }: Readonly<{ products: StorefrontProduct[] }>) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollParallax(ref);
  const [main, ...others] = products;

  return (
    <div
      ref={ref}
      className="relative mx-auto aspect-square w-[min(82vw,26rem)]"
      style={{ transform: 'translateY(calc(var(--scroll-y, 0) * 0.08px))' }}
    >
      <div data-reveal className="absolute inset-0">
        <DoilyFrame className="h-full w-full">
          {main?.imageUrl ? (
            <img
              src={main.imageUrl}
              alt={main.name}
              fetchPriority="high"
              className="h-full w-full scale-105 object-cover"
            />
          ) : (
            <CookieArt className="h-full w-full p-6" />
          )}
        </DoilyFrame>
      </div>

      {others.slice(0, SIDE_SLOTS.length).map((product, index) => {
        const slot = SIDE_SLOTS[index]!;
        return (
          <div
            key={product.id}
            data-reveal
            className={`absolute z-10 ${slot.className}`}
            style={{ '--reveal-delay': `${200 + index * 160}ms` } as CSSProperties}
          >
            <div
              className="motion-loop aspect-square animate-bob overflow-hidden rounded-full border-[5px] border-white bg-blush shadow-[0_16px_30px_-14px_rgba(74,29,26,0.5)]"
              style={{ '--tilt': slot.tilt, animationDelay: slot.delay } as CSSProperties}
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
        <p
          data-reveal
          className="absolute -bottom-1 right-[6%] z-20"
          style={{ '--reveal-delay': '520ms' } as CSSProperties}
        >
          <span
            data-sticker
            className="flex flex-col items-center rounded-[1.4rem] bg-white px-4 py-2 text-berry-ink shadow-[0_12px_24px_-12px_rgba(74,29,26,0.55)] ring-2 ring-strawberry"
          >
            <span className="max-w-[9rem] truncate text-xs font-semibold">{main.name}</span>
            <span className="font-treat text-xl tabular-nums text-primary">
              {formatPrice(main.price)}
            </span>
          </span>
        </p>
      )}

      <SparkleDoodle className="motion-loop absolute left-[4%] top-[2%] w-10 animate-bob [animation-delay:-1s]" />
      <SparkleDoodle className="motion-loop absolute bottom-[30%] right-[-4%] w-7 animate-bob [animation-delay:-3s]" />
      <HeartDoodle className="motion-loop absolute left-[18%] top-[-6%] w-9 animate-sway" />
    </div>
  );
}
