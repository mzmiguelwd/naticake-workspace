import { useState } from 'react';
import { Clock, Info, PackageSearch, Plus } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { Dialog } from '../../../../components/ui/Dialog';
import type { MenuProduct } from '../../../catalog/catalog.types';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../../../../utils/currency';
import { POS_MESSAGES, CHECKOUT_MESSAGES } from '../../pos.constants';

type MenuProductCardProps = {
  product: MenuProduct;
  onAdd: (product: MenuProduct) => void;
};

type ProductDetailDialogProps = {
  product: MenuProduct;
  onAdd: (product: MenuProduct) => void;
  onClose: () => void;
};

function ProductDetailDialog({ product, onAdd, onClose }: Readonly<ProductDetailDialogProps>) {
  const handleAddAndClose = () => {
    onAdd(product);
    onClose();
  };

  return (
    <Dialog title={product.name} size="md" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="aspect-16/10 overflow-hidden rounded-xl bg-surface-container-high/60">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-on-surface-variant/60">
              <PackageSearch className="h-10 w-10" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-semibold text-on-surface-variant">
              {product.category.name}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {product.prepTimeMinutes} {POS_MESSAGES.minutesUnit}
            </span>
          </div>

          <p className="text-lg font-bold tabular-nums text-primary">
            {CURRENCY_SYMBOL}
            {formatCatalogPrice(product.price)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-variant/20 bg-surface-container-lowest p-3.5">
          <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            {CHECKOUT_MESSAGES.product.description}
          </p>
          {product.description ? (
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-on-surface">
              {product.description}
            </p>
          ) : (
            <p className="mt-1.5 text-sm italic text-on-surface-variant">
              {CHECKOUT_MESSAGES.product.noDescription}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={onClose}>
            {CHECKOUT_MESSAGES.product.close}
          </Button>
          <Button icon={Plus} onClick={handleAddAndClose}>
            {POS_MESSAGES.addProduct}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export function MenuProductCard({ product, onAdd }: Readonly<MenuProductCardProps>) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  return (
    <>
      <article className="flex flex-col overflow-hidden rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-2.5 shadow-sm">
        <div className="relative mb-2.5 aspect-4/3 overflow-hidden rounded-xl bg-surface-container-high/60">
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

          <button
            type="button"
            onClick={() => setIsDetailOpen(true)}
            aria-label={CHECKOUT_MESSAGES.product.viewDetail(product.name)}
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-surface/85 text-on-surface shadow-sm backdrop-blur-sm transition-colors hover:bg-surface hover:text-primary active:scale-95"
          >
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-on-surface">
          {product.name}
        </h3>

        {/* Price and prep time on the left, a round add button in the corner (no repeated label). */}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-base font-bold leading-none tabular-nums text-primary">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(product.price)}
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-on-surface-variant">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              {product.prepTimeMinutes} {POS_MESSAGES.minutesUnit}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onAdd(product)}
            aria-label={CHECKOUT_MESSAGES.product.add(product.name)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container shadow-sm transition-all hover:brightness-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </article>

      {isDetailOpen && (
        <ProductDetailDialog
          product={product}
          onAdd={onAdd}
          onClose={() => setIsDetailOpen(false)}
        />
      )}
    </>
  );
}
