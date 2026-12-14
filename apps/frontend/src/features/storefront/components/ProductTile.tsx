import { Store } from 'lucide-react';

import { revealDelay } from '../storefront.hooks';
import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';

interface ProductTileProps {
  product: StorefrontProduct;
  /** Position in its section, to stagger the reveal along a row. */
  index: number;
}

/** A product led by its photo, with the price as a pink sticker. */
export function ProductTile({ product, index }: Readonly<ProductTileProps>) {
  return (
    <li data-reveal style={revealDelay(index)} className="flex flex-col">
      <div className="relative">
        <div className="aspect-square overflow-hidden rounded-[2rem] bg-surface-container-lowest shadow-[0_18px_40px_-24px_rgba(74,29,26,0.45)]">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <CookieArt className="h-full w-full bg-blush p-8" />
          )}
        </div>
        <span
          data-sticker
          className="absolute -bottom-3 right-3 rounded-full bg-secondary-container px-3.5 py-1.5 text-sm font-extrabold tabular-nums text-berry-ink shadow-md shadow-berry-ink/20"
        >
          {formatPrice(product.price)}
        </span>
      </div>

      <h3 className="mt-6 text-base font-bold leading-snug text-on-surface">{product.name}</h3>
      {product.description && (
        <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-on-surface-variant">
          {product.description}
        </p>
      )}
      {!product.availableOnWhatsApp && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
          <Store className="h-3.5 w-3.5" aria-hidden="true" />
          {M.storeOnly}
        </p>
      )}
    </li>
  );
}
