import { Minus, Plus } from 'lucide-react';

import type { MenuProduct } from '../../../catalog/catalog.types';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../../../../utils/currency';
import { MAX_QUANTITY_PER_PRODUCT } from '../../pos.constants';
import { BULK_ENTRY_MESSAGES as M } from './bulk-entry.constants';

interface BulkProductRowProps {
  product: MenuProduct;
  quantity: number;
  disabled: boolean;
  onChangeQuantity: (productId: string, nextQuantity: number) => void;
}

export function BulkProductRow({
  product,
  quantity,
  disabled,
  onChangeQuantity,
}: Readonly<BulkProductRowProps>) {
  const isSelected = quantity > 0;

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
        isSelected
          ? 'border-primary/40 bg-primary/5'
          : 'border-surface-variant/30 bg-surface-container-lowest'
      }`}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-on-surface">{product.name}</p>
        <p className="text-xs font-semibold tabular-nums text-on-surface-variant">
          {CURRENCY_SYMBOL}
          {formatCatalogPrice(product.price)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={disabled || quantity <= 0}
          onClick={() => onChangeQuantity(product.id, Math.max(0, quantity - 1))}
          aria-label={M.removeUnit(product.name)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95 disabled:opacity-40"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_QUANTITY_PER_PRODUCT}
          value={quantity}
          disabled={disabled}
          aria-label={M.quantityOf(product.name)}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const parsed = Number.parseInt(event.target.value, 10);
            const next = Number.isNaN(parsed)
              ? 0
              : Math.min(MAX_QUANTITY_PER_PRODUCT, Math.max(0, parsed));
            onChangeQuantity(product.id, next);
          }}
          className="h-8 w-12 rounded-lg border border-surface-variant/40 bg-surface text-center text-base font-bold tabular-nums text-on-surface focus:border-primary focus:outline-none"
        />

        <button
          type="button"
          disabled={disabled || quantity >= MAX_QUANTITY_PER_PRODUCT}
          onClick={() =>
            onChangeQuantity(product.id, Math.min(MAX_QUANTITY_PER_PRODUCT, quantity + 1))
          }
          aria-label={M.addUnit(product.name)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/40 bg-primary/10 text-primary transition-colors hover:bg-primary/20 active:scale-95 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
