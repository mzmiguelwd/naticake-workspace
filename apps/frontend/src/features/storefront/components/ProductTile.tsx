import { Store } from 'lucide-react';
import type { CSSProperties } from 'react';

import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';

interface ProductTileProps {
  product: StorefrontProduct;
  /** Position in its list, to stagger the entrance. */
  index: number;
  /** The category panel is open: the tiles pop in one after the other. */
  visible: boolean;
}

/** A product led by its round-cornered photo, with the price as a sticker. */
export function ProductTile({ product, index, visible }: Readonly<ProductTileProps>) {
  return (
    <li
      className="flex flex-col transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none"
      style={
        {
          transitionDelay: visible ? `${100 + (index % 8) * 60}ms` : '0ms',
          opacity: visible ? 1 : 0,
          transform: visible ? 'none' : 'translateY(16px) scale(0.96)',
        } as CSSProperties
      }
    >
      <div className="group relative">
        <div className="aspect-square overflow-hidden rounded-[2rem] bg-white shadow-[0_18px_40px_-24px_rgba(74,29,26,0.45)] ring-1 ring-strawberry/60">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <CookieArt className="h-full w-full bg-blush p-8" />
          )}
        </div>
        <span className="absolute -bottom-3 right-3 -rotate-6 rounded-full bg-strawberry px-3.5 py-1.5 text-sm font-extrabold tabular-nums text-berry-ink shadow-md shadow-berry-ink/20 ring-2 ring-white transition-transform group-hover:rotate-3">
          {formatPrice(product.price)}
        </span>
      </div>

      <h3 className="mt-6 text-base font-bold leading-snug text-berry-ink">{product.name}</h3>
      {product.description && (
        <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-berry-ink/70">
          {product.description}
        </p>
      )}
      {!product.availableOnWhatsApp && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-berry-ink/70">
          <Store className="h-3.5 w-3.5" aria-hidden="true" />
          {M.storeOnly}
        </p>
      )}
    </li>
  );
}
