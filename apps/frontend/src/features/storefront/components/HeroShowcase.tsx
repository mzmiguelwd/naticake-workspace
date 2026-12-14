import { type CSSProperties, useRef } from 'react';

import { useScrollParallax } from '../storefront.hooks';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';
import { DoilyFrame } from './DoilyFrame';
import { HeartDoodle, SparkleDoodle } from './Doodles';

/** The two smaller cookies land on the plate's rim after the big one, each with a tilt. */
const SIDE_SLOTS = [
  { className: 'left-[2%] top-[46%] w-[29%]', tilt: '-8deg', delay: '0.45s' },
  { className: 'right-[2%] top-[40%] w-[26%]', tilt: '9deg', delay: '0.7s' },
] as const;

/** A cake stand drawn in two strokes: plate and foot. */
function CakeStand({ className = '' }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 300 90" aria-hidden="true" focusable="false" className={className}>
      <ellipse cx="150" cy="18" rx="146" ry="16" fill="#fff" stroke="#4a1d1a" strokeWidth="4" />
      <path
        d="M8 18q142 30 284 0"
        fill="none"
        stroke="#ffc8c0"
        strokeWidth="4"
        strokeDasharray="2 9"
        strokeLinecap="round"
      />
      <path
        d="M132 34h36l-6 34h-24Z"
        fill="#ffc8c0"
        stroke="#4a1d1a"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <ellipse cx="150" cy="76" rx="52" ry="10" fill="#fff" stroke="#4a1d1a" strokeWidth="4" />
    </svg>
  );
}

/**
 * "Caigamos en la tentación", literally: on load the featured cookies fall onto a lace doily
 * on a cake stand, the big one first. Without photos, the illustrated cookie takes the plate.
 */
export function HeroShowcase({ products }: Readonly<{ products: StorefrontProduct[] }>) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollParallax(ref);
  const [main, ...others] = products;

  return (
    <div ref={ref} className="relative mx-auto aspect-[1/1.12] w-[min(84vw,26rem)]">
      <CakeStand className="absolute inset-x-[4%] bottom-0 w-[92%]" />

      <div
        className="absolute inset-x-[11%] top-[4%]"
        style={{ transform: 'translateY(calc(var(--scroll-y, 0) * 0.06px))' }}
      >
        <DoilyFrame className="w-full">
          <div className="motion-loop h-full w-full animate-drop [animation-delay:0.15s]">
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
          </div>
        </DoilyFrame>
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
              className="motion-loop aspect-square animate-bob overflow-hidden rounded-full border-4 border-white bg-blush shadow-[0_4px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink"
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
        <p className="motion-loop absolute bottom-[3%] right-[2%] z-20 animate-drop [animation-delay:0.95s]">
          <span className="flex -rotate-6 flex-col items-center rounded-2xl bg-white px-4 py-2 text-berry-ink shadow-[0_4px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink">
            <span className="max-w-[9rem] truncate text-xs font-semibold">{main.name}</span>
            <span className="font-treat text-xl tabular-nums text-primary">
              {formatPrice(main.price)}
            </span>
          </span>
        </p>
      )}

      <SparkleDoodle className="motion-loop absolute left-[2%] top-[4%] w-9 animate-bob [animation-delay:-1s]" />
      <HeartDoodle className="motion-loop absolute right-[4%] top-0 w-9 animate-sway" />
    </div>
  );
}
