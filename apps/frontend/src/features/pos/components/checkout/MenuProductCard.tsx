import { PackageSearch, Plus } from 'lucide-react';

import type { MenuProduct } from '../../../catalog/catalog.types';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL, POS_MESSAGES } from '../../pos.constants';

type MenuProductCardProps = {
  product: MenuProduct;
  onAdd: (product: MenuProduct) => void;
};

export function MenuProductCard({ product, onAdd }: Readonly<MenuProductCardProps>) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-3 shadow-sm">
      <div className="mb-3 aspect-4/3 overflow-hidden rounded-xl bg-surface-variant/20">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-on-surface-variant/60">
            <PackageSearch className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
      </div>

      <h3 className="text-sm font-bold leading-tight text-on-surface">{product.name}</h3>

      {product.description && (
        <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">{product.description}</p>
      )}

      <p className="mt-2 text-xs text-on-surface-variant">
        {POS_MESSAGES.prepTime}: {product.prepTimeMinutes} {POS_MESSAGES.minutesUnit}
      </p>

      <p className="mt-auto pt-3 text-base font-bold leading-none text-primary">
        {CURRENCY_SYMBOL}
        {formatCatalogPrice(product.price)}
      </p>

      <button
        type="button"
        onClick={() => onAdd(product)}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-bold text-on-primary transition-opacity hover:opacity-90 active:scale-[0.98]"
        aria-label={`${POS_MESSAGES.addProduct}: ${product.name}`}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        {POS_MESSAGES.addProduct}
      </button>
    </article>
  );
}
