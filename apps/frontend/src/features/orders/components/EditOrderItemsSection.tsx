import { useState } from 'react';
import { Minus, Package, Plus, Trash2 } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS } from '../../../components/ui/FormField';
import { formatCurrency } from '../../../utils/currency';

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
    <section className="space-y-3 border-t border-surface-variant/20 pt-5">
      <h3 className="flex items-center gap-2 text-sm font-bold text-on-surface">
        <Package className="h-4 w-4 text-primary" aria-hidden="true" />
        Productos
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
                    {formatCurrency(item.unitPrice)} c/u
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
                  aria-label={`Disminuir cantidad de ${item.name}`}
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
                  aria-label={`Aumentar cantidad de ${item.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-variant/40 text-on-surface transition-colors hover:bg-surface-variant/15 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.productId)}
                  disabled={disabled || items.length <= 1}
                  aria-label={`Quitar ${item.name}`}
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
            aria-label="Seleccionar producto para agregar"
            className={`${FORM_CONTROL_CLASS} min-w-0 flex-1`}
          >
            <option value="">Agregar otro producto…</option>
            {addableProducts.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} ({formatCurrency(product.price)})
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
            Agregar
          </Button>
        </div>
      )}
    </section>
  );
}
