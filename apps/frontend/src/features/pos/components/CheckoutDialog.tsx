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
      // Bloqueamos el scroll del fondo mientras el carrito esté abierto
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const handleClose = () => {
    dialogRef.current?.close();
    onClose();
  };

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);

  // Mapeamos el carrito al formato exacto que espera tu panel de checkout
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
      className="m-auto w-full max-w-4xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-surface p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      {/* Header Fijo */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-surface-variant/20 bg-surface/95 backdrop-blur px-6 py-4">
        <div className="flex items-center gap-2 text-on-surface">
          <ShoppingBag className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold">Resumen del Pedido</h2>
          <span className="bg-primary/10 text-primary px-2.5 py-0.5 rounded-full text-xs font-bold ml-1 border border-primary/20">
            {totalItems} items
          </span>
        </div>
        <button
          onClick={handleClose}
          className="rounded-full p-2 text-on-surface-variant hover:bg-surface-variant/20 transition-colors active:scale-95"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-2 lg:gap-6 p-2 lg:p-6">
        {/* Columna Izquierda: Lista de Productos Seleccionados */}
        <div className="flex-1 flex flex-col gap-4 p-4 lg:p-0">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-on-surface text-sm">Productos seleccionados</h3>
            <button
              type="button"
              onClick={onClearCart}
              className="text-xs font-bold text-error hover:bg-error/10 px-2 py-1 rounded-md transition-colors"
            >
              {POS_MESSAGES.clearCart}
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {cart.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-3 bg-surface-container-lowest p-3 rounded-xl border border-surface-variant/25 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-on-surface">{product.name}</p>
                  <p className="mt-0.5 text-xs font-semibold text-primary">
                    {CURRENCY_SYMBOL}
                    {formatCatalogPrice(product.price)}{' '}
                    <span className="opacity-60 font-medium">× {quantity}</span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 bg-surface-container border border-surface-variant/30 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(product.id, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-container-lowest text-on-surface hover:bg-surface-variant/30 active:scale-95 transition-all shadow-sm"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>

                  <span className="w-7 text-center text-xs font-bold tabular-nums">{quantity}</span>

                  <button
                    type="button"
                    onClick={() => onChangeQuantity(product.id, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-container-lowest text-on-surface hover:bg-surface-variant/30 active:scale-95 transition-all shadow-sm"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveProduct(product.id)}
                  className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-error hover:bg-error/10 transition-colors active:scale-95"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-surface-variant/20 pt-4">
            <span className="font-bold text-on-surface">{POS_MESSAGES.subtotal}</span>
            <span className="text-xl font-black text-primary tabular-nums">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(subtotal)}
            </span>
          </div>
        </div>

        {/* Columna Derecha: Formulario de Checkout (Datos de entrega y cliente) */}
        <div className="flex-[1.2] lg:border-l lg:border-surface-variant/20 lg:pl-6 flex flex-col">
          <OrderCheckoutPanel
            items={checkoutItems}
            subtotal={subtotal}
            onOrderCreated={onOrderCreated}
            onStartNewOrder={onClearCart}
          />
        </div>
      </div>
    </dialog>
  );
}
