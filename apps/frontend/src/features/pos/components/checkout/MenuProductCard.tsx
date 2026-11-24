import { PackageSearch, Plus } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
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

      <Button
        size="sm"
        icon={Plus}
        onClick={() => onAdd(product)}
        aria-label={`${POS_MESSAGES.addProduct}: ${product.name}`}
        className="mt-3 w-full"
      >
        {POS_MESSAGES.addProduct}
      </Button>
    </article>
  );
}
