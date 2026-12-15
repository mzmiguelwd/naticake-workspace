import { type CSSProperties, useState } from 'react';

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

/**
 * One half of the fortune cookie, drawn up to the crease in the middle. The right half is the
 * same drawing mirrored; both hug the crease (xMax), so closed they make one cookie.
 */
function CookieHalf({ side }: Readonly<{ side: 'left' | 'right' }>) {
  return (
    <svg
      viewBox="0 0 120 140"
      preserveAspectRatio="xMaxYMid meet"
      aria-hidden="true"
      focusable="false"
      className={`h-full w-full ${side === 'right' ? '-scale-x-100' : ''}`}
    >
      <path
        d="M120 14C70 10 14 40 10 86c-2 26 24 42 52 32 20-7 38-14 58-10Z"
        fill="#f2c590"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M120 46c-28 0-54 20-58 48-2 12 2 20 8 24"
        fill="none"
        stroke="#c98545"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M30 58c8-14 22-24 38-28"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.75"
      />
    </svg>
  );
}

/**
 * "¿No sabes qué pedir?": a fortune cookie that cracks open when tapped. The paper slip that
 * slides out suggests a product (photo, name, price) with a little note.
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
          <SparkleDoodle className="motion-loop absolute -top-2 right-4 z-10 w-9 animate-bob" />

          {/* The cookie: tapping it is the same as the button. Hidden from screen readers. */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={crack}
            className={`relative mx-auto flex h-40 w-56 ${open ? '' : 'motion-loop animate-bob'}`}
            style={{ '--tilt': '-4deg' } as CSSProperties}
          >
            <span
              className="flex h-full w-1/2 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none"
              style={{
                transformOrigin: '100% 80%',
                transform: open ? 'translateX(-22%) rotate(-28deg)' : 'none',
              }}
            >
              <CookieHalf side="left" />
            </span>
            <span
              className="-ml-px flex h-full w-1/2 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none"
              style={{
                transformOrigin: '0% 80%',
                transform: open ? 'translateX(22%) rotate(28deg)' : 'none',
              }}
            >
              <CookieHalf side="right" />
            </span>
          </button>

          {/* The paper slip, announced to screen readers when it changes. */}
          <div aria-live="polite" className={`relative ${open ? '-mt-14 min-h-[7.5rem]' : ''}`}>
            {product && pick && (
              <div
                key={round}
                className="motion-loop relative mx-auto flex max-w-xs animate-pop items-center gap-3 bg-white px-4 py-3 shadow-[0_4px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink"
                style={{ rotate: '-2deg' }}
              >
                <span className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-blush ring-2 ring-strawberry">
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
          {open && (
            <div className="mt-5 flex justify-center">
              <OrderOnWhatsAppLink />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
