import { Minus, Plus, Trash2 } from 'lucide-react';

import { SidePanel } from '../../../../components/ui/SidePanel';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import type { CreatedOrder } from '../../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../../../../utils/currency';
import { CHECKOUT_MESSAGES, POS_MESSAGES } from '../../pos.constants';
import type { CartLine } from './checkout.types';
import { OrderCheckoutPanel } from './OrderCheckoutPanel';

interface CheckoutPanelProps {
  cart: CartLine[];
  subtotal: number;
  onChangeQuantity: (productId: string, amount: number) => void;
  onRemoveProduct: (productId: string) => void;
  onClearCart: () => void;
  onClose: () => void;
  onOrderCreated: (order: CreatedOrder) => void;
}

/**
 * Mostrador checkout: the cart and the order form. Long content with several sections, so a panel
 * (docs/architecture/ui-patterns.md, rule 2): between the bars on phones, a wide sheet on desktop.
 */
export function CheckoutPanel({
  cart,
  subtotal,
  onChangeQuantity,
  onRemoveProduct,
  onClearCart,
  onClose,
  onOrderCreated,
}: Readonly<CheckoutPanelProps>) {
  const handleClearCart = () => {
    onClearCart();
    onClose();
  };

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);

  const checkoutItems = cart.map(({ product, quantity }) => ({
    productId: product.id,
    name: product.name,
    quantity,
    prepTimeMinutes: product.prepTimeMinutes,
  }));

  return (
    <SidePanel
      title={CHECKOUT_MESSAGES.title}
      size="lg"
      onClose={onClose}
      headerBadge={
        <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-bold tabular-nums text-primary">
          {CHECKOUT_MESSAGES.itemCount(totalItems)}
        </span>
      }
    >
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Left column: selected items */}
        <div className="flex flex-1 flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface">
              {CHECKOUT_MESSAGES.selectedProducts}
            </h3>
            <button
              type="button"
              onClick={handleClearCart}
              className="rounded-md px-2 py-1 text-xs font-bold text-error transition-colors hover:bg-error/10"
            >
              {POS_MESSAGES.clearCart}
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {cart.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest p-3 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-on-surface">{product.name}</p>
                  <p className="mt-0.5 text-xs font-semibold tabular-nums text-primary">
                    {CURRENCY_SYMBOL}
                    {formatCatalogPrice(product.price)}{' '}
                    <span className="font-medium opacity-60">× {quantity}</span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-lg border border-surface-variant/30 bg-surface-container p-0.5">
                  <button
                    type="button"
                    aria-label={CHECKOUT_MESSAGES.decrease(product.name)}
                    onClick={() => onChangeQuantity(product.id, -1)}
                    className="flex h-9 w-9 items-center justify-center rounded-md bg-surface-container-lowest text-on-surface shadow-sm transition-all hover:bg-surface-container-high/70 active:scale-95"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <span className="w-8 text-center text-sm font-bold tabular-nums">{quantity}</span>

                  <button
                    type="button"
                    aria-label={CHECKOUT_MESSAGES.increase(product.name)}
                    onClick={() => onChangeQuantity(product.id, 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-md bg-surface-container-lowest text-on-surface shadow-sm transition-all hover:bg-surface-container-high/70 active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  aria-label={CHECKOUT_MESSAGES.remove(product.name)}
                  onClick={() => onRemoveProduct(product.id)}
                  className="ml-1 flex h-9 w-9 items-center justify-center rounded-lg text-error transition-colors hover:bg-error/10 active:scale-95"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-surface-variant/20 pt-4">
            <span className="font-bold text-on-surface">{POS_MESSAGES.subtotal}</span>
            <span className="text-xl font-black tabular-nums text-primary">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(subtotal)}
            </span>
          </div>
        </div>

        {/* Right column: checkout form */}
        <div className="flex flex-[1.2] flex-col lg:border-l lg:border-surface-variant/20 lg:pl-6">
          <OrderCheckoutPanel
            items={checkoutItems}
            subtotal={subtotal}
            onOrderCreated={onOrderCreated}
          />
        </div>
      </div>
    </SidePanel>
  );
}
