import { useEffect, useRef } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';

import { formatCatalogPrice } from '../../catalog/catalog.utils';
import { CURRENCY_SYMBOL, POS_MESSAGES } from '../pos.constants';
import type { CartLine } from './LiveCheckoutTab';
import { OrderCheckoutPanel } from './OrderCheckoutPanel';

interface CheckoutDialogProps {
  cart: CartLine[];
  subtotal: number;
  onChangeQuantity: (productId: string, amount: number) => void;
  onRemoveProduct: (productId: string) => void;
  onClearCart: () => void;
  onClose: () => void;
  onOrderCreated: () => void;
}

export function CheckoutDialog({
  cart,
  subtotal,
  onChangeQuantity,
  onRemoveProduct,
  onClearCart,
  onClose,
  onOrderCreated,
}: Readonly<CheckoutDialogProps>) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    }

    return () => {
      if (dialog?.open) dialog.close();
      document.body.style.overflow = '';
    };
  }, []);

  const handleClose = () => {
    dialogRef.current?.close();
    onClose();
  };

  const handleClearCart = () => {
    onClearCart();
    handleClose();
  };

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);

  const checkoutItems = cart.map(({ product, quantity }) => ({
    productId: product.id,
    name: product.name,
    quantity,
    prepTimeMinutes: product.prepTimeMinutes,
  }));

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="m-auto max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-surface p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      {/* Sticky header */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-surface-variant/20 bg-surface/95 px-6 py-4 backdrop-blur">
        <div className="flex items-center gap-2 text-on-surface">
          <ShoppingBag className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-bold">Resumen del Pedido</h2>
          <span className="ml-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
            {totalItems} {totalItems === 1 ? 'ítem' : 'ítems'}
          </span>
        </div>
        <button
          type="button"
          aria-label="Cerrar resumen del pedido"
          onClick={handleClose}
          className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-variant/20 active:scale-95"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-2 p-2 lg:flex-row lg:gap-6 lg:p-6">
        {/* Left column: selected items */}
        <div className="flex flex-1 flex-col gap-4 p-4 lg:p-0">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface">Productos seleccionados</h3>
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
                  <p className="mt-0.5 text-xs font-semibold text-primary">
                    {CURRENCY_SYMBOL}
                    {formatCatalogPrice(product.price)}{' '}
                    <span className="font-medium opacity-60">× {quantity}</span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-lg border border-surface-variant/30 bg-surface-container p-0.5">
                  <button
                    type="button"
                    aria-label={`Disminuir cantidad de ${product.name}`}
                    onClick={() => onChangeQuantity(product.id, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-container-lowest text-on-surface shadow-sm transition-all hover:bg-surface-variant/30 active:scale-95"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <span className="w-7 text-center text-xs font-bold tabular-nums">{quantity}</span>

                  <button
                    type="button"
                    aria-label={`Aumentar cantidad de ${product.name}`}
                    onClick={() => onChangeQuantity(product.id, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-container-lowest text-on-surface shadow-sm transition-all hover:bg-surface-variant/30 active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  aria-label={`Eliminar ${product.name}`}
                  onClick={() => onRemoveProduct(product.id)}
                  className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-error transition-colors hover:bg-error/10 active:scale-95"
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

        {/* Right column: checkout form (delivery, customer & payment) */}
        <div className="flex flex-[1.2] flex-col lg:border-l lg:border-surface-variant/20 lg:pl-6">
          <OrderCheckoutPanel
            items={checkoutItems}
            subtotal={subtotal}
            onOrderCreated={onOrderCreated}
            onStartNewOrder={handleClearCart}
          />
        </div>
      </div>
    </dialog>
  );
}
