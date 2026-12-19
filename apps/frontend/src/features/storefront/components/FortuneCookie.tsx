import { useState } from 'react';

import {
  DEFAULT_FORTUNE_NOTES,
  STOREFRONT_ANCHORS as A,
  STOREFRONT_MESSAGES as M,
} from '../storefront.constants';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';
import { SparkleDoodle } from './Doodles';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';
import { ScallopEdge } from './ScallopEdge';

const INK = '#4a1d1a';

/** A different index than the last one, so "Abrir otra" always brings something new. */
function pickAnother(length: number, previous: number | null): number {
  if (length <= 1) return 0;
  const next = Math.floor(Math.random() * (length - 1));
  return previous !== null && next >= previous ? next + 1 : next;
}

/** The zigzag crack down the middle, shared by both halves so they fit back together. */
const CRACK = 'M100 8 92 40l16 30-14 32 16 32-14 32 8 26';

/** Chocolate chips on each half, kept clear of the crack. */
const CHIPS = {
  left: [
    [52, 58, 9],
    [36, 112, 8],
    [68, 148, 9],
    [66, 98, 6],
  ],
  right: [
    [142, 52, 8],
    [156, 108, 9],
    [130, 150, 8],
    [134, 92, 6],
  ],
} as const;

/**
 * One half of a classic chocolate chip cookie, drawn on the whole cookie's canvas so the two
 * halves overlap exactly when closed. Each half follows the crack, then the rim back to the top.
 */
function CookieHalf({ side }: Readonly<{ side: 'left' | 'right' }>) {
  const rim = side === 'left' ? 'A92 92 0 1 1 100 8Z' : 'A92 92 0 0 0 100 8Z';
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
      className="absolute inset-0 h-full w-full"
    >
      <path
        d={`${CRACK}${rim}`}
        fill="#e8b678"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {CHIPS[side].map(([cx, cy, r]) => (
        <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={r} ry={r * 0.8} fill={INK} />
      ))}
    </svg>
  );
}

/**
 * "¿No sabes qué pedir?": a classic cookie that breaks in two when tapped. The card that rises
 * from it suggests a product (photo, name, price) with a little note. The space below opens
 * smoothly instead of jumping, so the section grows gently.
 */
export function FortuneCookie({
  products,
  notes: savedNotes,
}: Readonly<{ products: StorefrontProduct[]; notes: string[] }>) {
  const choices = products.filter((product) => product.availableOnWhatsApp);
  const notes: readonly string[] = savedNotes.length > 0 ? savedNotes : DEFAULT_FORTUNE_NOTES;
  const [pick, setPick] = useState<{ product: number; note: number } | null>(null);
  const [round, setRound] = useState(0);
  if (choices.length === 0) return null;

  const open = pick !== null;
  const product = pick ? choices[pick.product] : undefined;

  const crack = () => {
    setPick((current) => ({
      product: pickAnother(choices.length, current?.product ?? null),
      note: pickAnother(notes.length, current?.note ?? null),
    }));
    setRound((value) => value + 1);
  };

  return (
    <section
      id={A.fortune}
      aria-labelledby="fortune-title"
      className="relative scroll-mt-24 bg-strawberry"
    >
      <ScallopEdge className="text-butter" />
      <div className="mx-auto grid max-w-5xl items-center gap-8 px-5 pb-16 pt-12 sm:px-8 md:grid-cols-2 md:pb-20">
        <div data-reveal className="text-center md:text-left">
          <h2
            id="fortune-title"
            className="font-treat text-[clamp(2.3rem,9vw,3.8rem)] leading-tight text-berry-ink"
          >
            {M.fortuneTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-xs text-berry-ink/80 md:mx-0">{M.fortuneIntro}</p>
          <button
            type="button"
            onClick={crack}
            className="mt-6 inline-flex h-12 items-center rounded-full bg-white px-7 font-bold text-primary shadow-[0_5px_0_0_rgba(74,29,26,0.95)] ring-2 ring-berry-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 active:translate-y-1 active:shadow-none"
          >
            {open ? M.fortuneAgain : M.fortuneOpen}
          </button>
        </div>

        <div data-reveal className="relative mx-auto w-[min(86vw,24rem)]">
          <SparkleDoodle className="motion-loop absolute -top-2 right-4 z-10 w-9 animate-float" />

          {/* The cookie: tapping it is the same as the button. Hidden from screen readers. */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={crack}
            className={`relative mx-auto block size-44 ${open ? '' : 'motion-loop animate-float'}`}
          >
            {(['left', 'right'] as const).map((side) => (
              <span
                key={side}
                className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{
                  transformOrigin: '50% 100%',
                  transform: open
                    ? `translateX(${side === 'left' ? '-10%' : '10%'}) rotate(${side === 'left' ? '-8deg' : '8deg'})`
                    : 'none',
                }}
              >
                <CookieHalf side={side} />
              </span>
            ))}
          </button>

          {/* The suggestion. Its row grows from nothing, so the section opens without a jump. */}
          <div
            inert={!open}
            className={`grid transition-[grid-template-rows,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
          >
            <div className="overflow-hidden">
              <div aria-live="polite" className="px-1 pt-6">
                {product && pick && (
                  <div
                    key={round}
                    className="motion-loop relative mx-auto flex max-w-xs animate-rise items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_8px_24px_-12px_rgba(74,29,26,0.45)]"
                  >
                    <span className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-blush">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <CookieArt className="h-full w-full p-2" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-berry-ink/60">
                        {M.fortunePick}
                      </span>
                      <span className="block font-treat text-xl leading-tight text-primary">
                        {product.name}
                      </span>
                      <span className="block text-sm font-bold tabular-nums text-berry-ink">
                        {formatPrice(product.price)}
                      </span>
                      <span className="mt-0.5 block text-xs italic text-berry-ink/70">
                        {notes[pick.note]}
                      </span>
                    </span>
                  </div>
                )}
              </div>
              <div className="flex justify-center pb-2 pt-5">
                <OrderOnWhatsAppLink />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
