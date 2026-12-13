import { useState } from 'react';
import { Minus, Package, Plus, Trash2 } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { FORM_CONTROL_CLASS } from '../../../../components/ui/FormField';
import { formatCurrency } from '../../../../utils/currency';
import { EDIT_ORDER_MESSAGES } from './edit-order.constants';

const M = EDIT_ORDER_MESSAGES.items;

export interface EditableCatalogProduct {
  id: string;
  name: string;
  price: number;
}

export interface EditableOrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

interface EditOrderItemsSectionProps {
  items: EditableOrderItem[];
  addableProducts: EditableCatalogProduct[];
  showPrices: boolean;
  disabled?: boolean;
  onQuantityChange: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onAddProduct: (productId: string) => void;
}

/** Products of the order: change quantities, remove (one must stay) or add from the menu. */
export function EditOrderItemsSection({
  items,
  addableProducts,
  showPrices,
  disabled = false,
  onQuantityChange,
  onRemoveItem,
  onAddProduct,
}: Readonly<EditOrderItemsSectionProps>) {
  const [productToAdd, setProductToAdd] = useState('');

  const handleAdd = () => {
    if (!productToAdd) return;
    onAddProduct(productToAdd);
    setProductToAdd('');
  };

  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-bold text-on-surface">
        <Package className="h-4 w-4 text-primary" aria-hidden="true" />
        {M.title}
      </h3>

      <ul className="space-y-2">
        {items.map((item) => {
          const lineTotal = item.unitPrice * item.quantity;

          return (
            <li
              key={item.productId}
              className="flex flex-col gap-2.5 rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-on-surface">{item.name}</p>
                {showPrices && item.unitPrice > 0 && (
                  <p className="mt-0.5 text-xs tabular-nums text-on-surface-variant">
                    {M.unitPrice(formatCurrency(item.unitPrice))}
                    <span className="mx-1.5 opacity-50">·</span>
                    <strong className="font-semibold text-on-surface">
                      {formatCurrency(lineTotal)}
                    </strong>
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => onQuantityChange(item.productId, -1)}
                  disabled={disabled || item.quantity <= 1}
                  aria-label={M.decrease(item.name)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-variant/40 text-on-surface transition-colors hover:bg-surface-variant/15 disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="w-7 text-center text-sm font-bold tabular-nums text-on-surface">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onQuantityChange(item.productId, 1)}
                  disabled={disabled}
                  aria-label={M.increase(item.name)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-variant/40 text-on-surface transition-colors hover:bg-surface-variant/15 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.productId)}
                  disabled={disabled || items.length <= 1}
                  aria-label={M.remove(item.name)}
                  className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-error/80 transition-colors hover:bg-error/10 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {addableProducts.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={productToAdd}
            disabled={disabled}
            onChange={(e) => setProductToAdd(e.target.value)}
            aria-label={M.addLabel}
            className={`${FORM_CONTROL_CLASS} min-w-0 flex-1`}
          >
            <option value="">{M.addPlaceholder}</option>
            {addableProducts.map((product) => (
              <option key={product.id} value={product.id}>
                {M.addOption(product.name, formatCurrency(product.price))}
              </option>
            ))}
          </select>
          <Button
            type="button"
            size="sm"
            variant="soft"
            onClick={handleAdd}
            disabled={disabled || !productToAdd}
          >
            {M.add}
          </Button>
        </div>
      )}
    </section>
  );
}
