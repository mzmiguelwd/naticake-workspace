import { Store } from 'lucide-react';
import type { CSSProperties } from 'react';

import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';

interface ProductTileProps {
  product: StorefrontProduct;
  /** Position on the shelf, to stagger the entrance when a category is chosen. */
  index: number;
}

/** A product on the shelf: its photo framed like a label, with the price on a little tag. */
export function ProductTile({ product, index }: Readonly<ProductTileProps>) {
  return (
    <li
      className="motion-loop flex animate-pop flex-col"
      style={{ animationDelay: `${(index % 8) * 55}ms` } as CSSProperties}
    >
      <div className="group relative">
        <div className="aspect-square overflow-hidden rounded-[1.6rem] bg-white shadow-[0_4px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink">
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
        <span className="absolute -bottom-3 right-3 -rotate-6 rounded-md bg-strawberry px-3 py-1 text-sm font-extrabold tabular-nums text-berry-ink ring-2 ring-berry-ink transition-transform group-hover:rotate-2">
          {formatPrice(product.price)}
        </span>
      </div>

      <h4 className="mt-6 text-base font-bold leading-snug text-berry-ink">{product.name}</h4>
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
