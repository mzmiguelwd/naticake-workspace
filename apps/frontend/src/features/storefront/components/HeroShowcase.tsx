import { type CSSProperties, useRef } from 'react';

import { useScrollParallax } from '../storefront.hooks';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';

/**
 * Where each photo sits and how it drifts as the page scrolls (`--scroll-y`, in px):
 * the big one turns slowly, the small ones rise at different speeds.
 */
const SLOTS: { className: string; style: CSSProperties }[] = [
  {
    className: 'left-[18%] top-[10%] z-10 w-[64%]',
    style: { transform: 'rotate(calc(-4deg + var(--scroll-y, 0) * 0.03deg))' },
  },
  {
    className: 'bottom-0 left-0 z-20 w-[38%]',
    style: {
      transform: 'translateY(calc(var(--scroll-y, 0) * -0.12px)) rotate(8deg)',
    },
  },
  {
    className: 'right-0 top-0 w-[34%]',
    style: {
      transform: 'translateY(calc(var(--scroll-y, 0) * 0.08px)) rotate(-10deg)',
    },
  },
];

const PHOTO_CLASS =
  'aspect-square overflow-hidden rounded-full border-[6px] border-white/90 bg-blush shadow-[0_24px_50px_-18px_rgba(74,29,26,0.6)]';

/** Round photos of real products, served like cookies on a plate. */
export function HeroShowcase({ products }: Readonly<{ products: StorefrontProduct[] }>) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollParallax(ref);

  if (products.length === 0) {
    return (
      <div ref={ref} className="mx-auto w-full max-w-xs md:max-w-sm">
        <CookieArt className="w-full drop-shadow-[0_24px_30px_rgba(74,29,26,0.4)]" />
      </div>
    );
  }

  const [main] = products;

  return (
    <div ref={ref} className="relative mx-auto aspect-[1/0.92] w-full max-w-sm md:max-w-md">
      {products.map((product, index) => {
        const slot = SLOTS[index] ?? SLOTS[0]!;
        return (
          <div
            key={product.id}
            data-reveal
            className={`absolute ${slot.className}`}
            style={{ '--reveal-delay': `${index * 140}ms` } as CSSProperties}
          >
            <div className={PHOTO_CLASS} style={slot.style}>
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
          className="absolute bottom-[14%] right-[4%] z-30"
          style={{ '--reveal-delay': '420ms' } as CSSProperties}
        >
          <span
            data-sticker
            className="flex flex-col rounded-2xl bg-secondary-container px-4 py-2 text-berry-ink shadow-lg shadow-berry-ink/30"
          >
            <span className="text-xs font-semibold">{main.name}</span>
            <span className="text-lg font-extrabold tabular-nums">{formatPrice(main.price)}</span>
          </span>
        </p>
      )}
    </div>
  );
}
