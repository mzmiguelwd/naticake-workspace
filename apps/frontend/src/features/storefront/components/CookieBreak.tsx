import { useState } from 'react';

import { STOREFRONT_ANCHORS as A, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { SparkleDoodle } from './Doodles';
import { OrderOnWhatsAppLink } from './OrderOnWhatsAppLink';

/** The crack runs down the middle in a zigzag; each half keeps its side of it. */
const CRACK = ['52% 0', '46% 18%', '55% 34%', '45% 52%', '54% 70%', '47% 86%', '52% 100%'];
const LEFT_HALF = `polygon(0 0, ${CRACK.join(', ')}, 0 100%)`;
const RIGHT_HALF = `polygon(100% 0, ${CRACK.join(', ')}, 100% 100%)`;

/** Where the cookies sit on the table: a staggered trio, smaller at the back. */
const SPOTS = [
  'left-[2%] top-[34%] z-30 w-[52%]',
  'right-[2%] top-[18%] z-20 w-[44%]',
  'left-[30%] top-0 z-10 w-[36%]',
] as const;

function BreakableCookie({
  product,
  open,
  onToggle,
  spot,
}: Readonly<{ product: StorefrontProduct; open: boolean; onToggle: () => void; spot: string }>) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={open}
      aria-label={open ? M.breakClose(product.name) : M.breakOpen(product.name)}
      data-cookie
      data-open={open ? '' : undefined}
      className={`group absolute aspect-square rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 ${spot}`}
    >
      {/* The filling the crack reveals. */}
      <span
        aria-hidden="true"
        className={`absolute inset-[22%] rounded-full bg-[radial-gradient(circle_at_50%_40%,#fffaf7_0%,#ffc8c0_55%,#ff8f86_100%)] blur-[2px] transition-transform duration-500 ${open ? 'scale-125' : 'scale-50'}`}
      />
      {(['left', 'right'] as const).map((half) => (
        <span
          key={half}
          data-half={half}
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-full shadow-[0_22px_30px_-18px_rgba(74,29,26,0.6)]"
          style={{ clipPath: half === 'left' ? LEFT_HALF : RIGHT_HALF }}
        >
          <img src={product.imageUrl ?? undefined} alt="" className="h-full w-full object-cover" />
        </span>
      ))}
      {/* Pulsing dot that invites the tap; it hides once the cookie is open. */}
      <span
        aria-hidden="true"
        className={`motion-loop absolute right-[14%] top-[14%] h-5 w-5 animate-hotspot rounded-full border-[3px] border-white bg-primary transition-opacity ${open ? 'opacity-0' : 'opacity-100'}`}
      />
    </button>
  );
}

/**
 * "Parte tu antojo": up to three cookies on a pastel table. Tapping one breaks it in two
 * and tells its name, what it has inside and its price.
 */
export function CookieBreak({ products }: Readonly<{ products: StorefrontProduct[] }>) {
  const cookies = products.filter((product) => product.imageUrl).slice(0, SPOTS.length);
  const [openId, setOpenId] = useState<string | null>(null);
  if (cookies.length === 0) return null;

  const opened = cookies.find((product) => product.id === openId);

  return (
    <section
      id={A.cookies}
      aria-labelledby="break-title"
      className="relative scroll-mt-20 overflow-hidden bg-[linear-gradient(180deg,#fffaf7_0%,#ffe3de_100%)] pb-20 pt-6"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-5 sm:px-8 md:grid-cols-2">
        <div data-reveal className="text-center md:text-left">
          <h2
            id="break-title"
            className="font-treat text-[clamp(2.4rem,9vw,4rem)] leading-tight text-berry-ink"
          >
            {M.breakTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-xs text-berry-ink/70 md:mx-0">{M.breakHint}</p>

          {/* What the opened cookie has inside: announced politely to screen readers. */}
          <div aria-live="polite" className="mx-auto mt-6 min-h-[9.5rem] max-w-sm md:mx-0">
            {opened && (
              <div
                key={opened.id}
                className="animate-pop rounded-[1.8rem] bg-white p-5 text-left shadow-[0_18px_36px_-22px_rgba(74,29,26,0.6)] ring-2 ring-strawberry motion-reduce:animate-none"
              >
                <p className="font-treat text-2xl leading-tight text-primary">{opened.name}</p>
                {opened.description && (
                  <p className="mt-1.5 text-sm leading-relaxed text-berry-ink/75">
                    {opened.description}
                  </p>
                )}
                <p className="mt-3 text-lg font-extrabold tabular-nums text-berry-ink">
                  {formatPrice(opened.price)}
                </p>
              </div>
            )}
          </div>
          <OrderOnWhatsAppLink className="mt-2" />
        </div>

        <div data-reveal className="relative mx-auto aspect-[1/0.9] w-[min(88vw,30rem)]">
          <span
            aria-hidden="true"
            className="absolute inset-x-[4%] bottom-[2%] h-[38%] rounded-[50%] bg-strawberry/70"
          />
          <SparkleDoodle className="motion-loop absolute right-[6%] top-[2%] z-40 w-9 animate-bob" />
          {cookies.map((product, index) => (
            <BreakableCookie
              key={product.id}
              product={product}
              spot={SPOTS[index]!}
              open={product.id === openId}
              onToggle={() => setOpenId((current) => (current === product.id ? null : product.id))}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
