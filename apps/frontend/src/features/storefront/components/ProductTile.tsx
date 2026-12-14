import { Store } from 'lucide-react';

import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontProduct } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { CookieArt } from './CookieArt';

/** A product led by its photo, with the price as a caramel sticker. */
export function ProductTile({ product }: Readonly<{ product: StorefrontProduct }>) {
  return (
    <li className="flex flex-col">
      <div className="relative">
        <div className="aspect-square overflow-hidden rounded-[2rem] bg-milk">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <CookieArt className="h-full w-full p-8 opacity-80" />
          )}
        </div>
        <span className="absolute -bottom-3 right-3 -rotate-6 rounded-full bg-caramel px-3.5 py-1.5 text-sm font-extrabold tabular-nums text-choco shadow-md shadow-choco/20">
          {formatPrice(product.price)}
        </span>
      </div>

      <h3 className="mt-6 text-base font-bold leading-snug text-choco">{product.name}</h3>
      {product.description && (
        <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-cocoa/80">
          {product.description}
        </p>
      )}
      {!product.availableOnWhatsApp && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-cocoa/70">
          <Store className="h-3.5 w-3.5" aria-hidden="true" />
          {M.storeOnly}
        </p>
      )}
    </li>
  );
}
