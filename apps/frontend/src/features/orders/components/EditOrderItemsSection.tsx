import { useState } from 'react';
import { AlertCircle, Minus, Plus, Trash2 } from 'lucide-react';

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
  showTotals: boolean;
  nextTotal: number;
  confirmedPaid: number;
  isBelowPaid: boolean;
  onQuantityChange: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onAddProduct: (productId: string) => void;
}

export function EditOrderItemsSection({
  items,
  addableProducts,
  showTotals,
  nextTotal,
  confirmedPaid,
  isBelowPaid,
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
      <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
        Productos
      </p>

      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.productId}
            className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-3.5 py-2.5"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-on-surface">{item.name}</p>
              {item.unitPrice > 0 && (
                <p className="text-xs text-on-surface-variant">
                  {formatCurrency(item.unitPrice)} c/u
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onQuantityChange(item.productId, -1)}
                disabled={item.quantity <= 1}
                aria-label={`Disminuir cantidad de ${item.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-variant/40 text-on-surface hover:bg-surface-variant/15 disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="w-6 text-center text-sm font-bold text-on-surface">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onQuantityChange(item.productId, 1)}
                aria-label={`Aumentar cantidad de ${item.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-variant/40 text-on-surface hover:bg-surface-variant/15"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onRemoveItem(item.productId)}
                disabled={items.length <= 1}
                aria-label={`Quitar ${item.name}`}
                className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-error/80 hover:bg-error/10 disabled:opacity-30"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {addableProducts.length > 0 && (
        <div className="flex gap-2">
          <select
            value={productToAdd}
            onChange={(e) => setProductToAdd(e.target.value)}
            aria-label="Seleccionar producto para agregar"
            className={`${FORM_CONTROL_CLASS} flex-1`}
          >
            <option value="">Agregar otro producto...</option>
            {addableProducts.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} ({formatCurrency(product.price)})
              </option>
            ))}
          </select>
          <Button size="sm" variant="soft" onClick={handleAdd} disabled={!productToAdd}>
            Agregar
          </Button>
        </div>
      )}

      {showTotals && (
        <div className="space-y-1 rounded-xl border border-surface-variant/20 bg-surface-container-lowest p-3.5 text-sm">
          <div className="flex justify-between font-black text-on-surface">
            <span>Nuevo total</span>
            <span>{formatCurrency(nextTotal)}</span>
          </div>
          {confirmedPaid > 0 && (
            <div className="flex justify-between text-xs text-on-surface-variant">
              <span>Ya abonado</span>
              <span className="font-bold text-emerald-700">{formatCurrency(confirmedPaid)}</span>
            </div>
          )}
          {isBelowPaid && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              El total no puede quedar por debajo de lo ya abonado.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
