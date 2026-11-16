import { Minus, PackageSearch, Plus, Search, ShoppingBag, Trash2, User } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ErrorState } from '../../../components/ui/states/ErrorState';
import { formatCatalogPrice } from '../../catalog/catalog.utils';
import type { MenuProduct } from '../../catalog/catalog.types';
import { MENU_SKELETON_CARDS, POS_MESSAGES, CURRENCY_SYMBOL } from '../pos.constants';
import { useMenu, useMenuSections } from '../pos.hooks';
import { MenuProductCard } from './MenuProductCard';
import { OrderCheckoutPanel } from './OrderCheckoutPanel';

const MAX_QUANTITY_PER_PRODUCT = 50;
const MAX_TOTAL_QUANTITY = 100;

type CartLine = {
  product: MenuProduct;
  quantity: number;
};

function MenuSkeleton() {
  return (
    <div className="px-4 py-4">
      <div className="mb-4 grid grid-cols-2 gap-4">
        {Array.from({ length: MENU_SKELETON_CARDS }, (_, index) => (
          <div
            key={index}
            className="animate-pulse rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-3"
          >
            <div className="mb-3 aspect-4/3 rounded-xl bg-surface-variant/30" />
            <div className="mb-2 h-3 w-1/3 rounded bg-surface-variant/30" />
            <div className="mb-3 h-4 w-3/4 rounded bg-surface-variant/30" />
            <div className="h-4 w-1/2 rounded bg-surface-variant/30" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function LiveCheckoutTab() {
  const { data, isLoading, error, retry } = useMenu();
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isOrderCreated, setIsOrderCreated] = useState(false);

  const products = data ?? [];
  const sections = useMenuSections(products, search);

  const addProduct = (product: MenuProduct) => {
    setCart((current) => {
      if (isOrderCreated) return current;

      const total = current.reduce((sum, item) => sum + item.quantity, 0);

      if (total >= MAX_TOTAL_QUANTITY) return current;

      const existing = current.find((item) => item.product.id === product.id);

      if (existing) {
        if (existing.quantity >= MAX_QUANTITY_PER_PRODUCT) return current;

        return current.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }

      return [...current, { product, quantity: 1 }];
    });
  };

  const changeQuantity = (productId: string, amount: number) => {
    setCart((current) => {
      if (isOrderCreated) return current;

      const target = current.find((item) => item.product.id === productId);

      if (!target) return current;

      const total = current.reduce((sum, item) => sum + item.quantity, 0);
      const nextQuantity = target.quantity + amount;

      if (nextQuantity > MAX_QUANTITY_PER_PRODUCT) return current;
      if (nextQuantity > target.quantity && total >= MAX_TOTAL_QUANTITY) return current;

      return current.flatMap((item) => {
        if (item.product.id !== productId) return [item];

        return nextQuantity <= 0 ? [] : [{ ...item, quantity: nextQuantity }];
      });
    });
  };

  const removeProduct = (productId: string) => {
    setCart((current) => {
      if (isOrderCreated) return current;

      return current.filter((item) => item.product.id !== productId);
    });
  };

  const clearCart = () => setCart([]);

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);

  // EC-01
  if (isLoading && !data) return <MenuSkeleton />;

  // EC-03
  if (error) {
    return (
      <div className="px-4 py-4">
        <ErrorState message={error.message} onRetry={retry} />
      </div>
    );
  }

  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-left-2 duration-300">
      <div className="px-4 py-2 flex items-center gap-2">
        <div className="relative flex-1 flex items-center bg-surface-variant/20 rounded-2xl border border-surface-variant/30">
          <Search className="text-on-surface-variant/70 ml-3.5 w-5 h-5" />
          <input
            className="w-full bg-transparent py-3 pl-2.5 pr-4 text-sm placeholder:text-on-surface-variant/60 focus:outline-none"
            aria-label={POS_MESSAGES.searchLabel}
            placeholder={POS_MESSAGES.searchPlaceholder}
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <Link
          to="/customers"
          className="flex items-center gap-1.5 px-3 py-3 rounded-2xl bg-surface-container-lowest border border-surface-variant/30 text-xs font-bold text-on-surface hover:text-primary hover:border-primary/40 shadow-sm transition-all shrink-0 active:scale-95"
          title={POS_MESSAGES.customersLinkTitle}
        >
          <User className="w-4 h-4 text-primary" />
          <span>{POS_MESSAGES.customersLink}</span>
        </Link>
      </div>

      {/* EC-02 */}
      {sections.length === 0 ? (
        <div className="mx-4 mt-4 flex flex-col items-center gap-2 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest px-6 py-10 text-center">
          <PackageSearch className="h-8 w-8 text-on-surface-variant" aria-hidden="true" />
          <p className="font-semibold text-on-surface">
            {products.length === 0 ? POS_MESSAGES.emptyMenu : POS_MESSAGES.noResults}
          </p>
        </div>
      ) : (
        <div className="space-y-6 px-4 pb-6">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={`menu-category-${section.id}`}>
              <h2
                id={`menu-category-${section.id}`}
                className="mb-3 text-sm font-bold uppercase tracking-wider text-on-surface-variant"
              >
                {section.name}
              </h2>

              <div className="grid grid-cols-2 gap-4">
                {section.products.map((product) => (
                  <MenuProductCard key={product.id} product={product} onAdd={addProduct} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Cart */}
      <section className="mx-4 mb-6 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-bold text-on-surface">{POS_MESSAGES.cartTitle}</h2>
            {totalItems >= MAX_TOTAL_QUANTITY && (
              <p className="mb-3 text-xs font-semibold text-error" role="status">
                El pedido alcanzó el límite de 100 unidades.
              </p>
            )}
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
              {totalItems}
            </span>
          </div>

          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              disabled={isOrderCreated}
              className="text-xs font-semibold text-error hover:underline"
            >
              {POS_MESSAGES.clearCart}
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <p className="py-5 text-center text-sm text-on-surface-variant">
            {POS_MESSAGES.emptyCart}
          </p>
        ) : (
          <>
            <div className="divide-y divide-surface-variant/20">
              {cart.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-on-surface">{product.name}</p>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      {CURRENCY_SYMBOL}
                      {formatCatalogPrice(product.price)} × {quantity}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => changeQuantity(product.id, -1)}
                      disabled={isOrderCreated}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-variant/30 text-on-surface"
                      aria-label={`Disminuir ${product.name}`}
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    <span className="w-7 text-center text-sm font-bold tabular-nums">
                      {quantity}
                    </span>

                    <button
                      type="button"
                      onClick={() => changeQuantity(product.id, 1)}
                      disabled={isOrderCreated || quantity >= MAX_QUANTITY_PER_PRODUCT}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-variant/30 text-on-surface disabled:opacity-40"
                      aria-label={`Aumentar ${product.name}`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeProduct(product.id)}
                      disabled={isOrderCreated}
                      className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-error hover:bg-error/10"
                      aria-label={`Eliminar ${product.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-surface-variant/30 pt-4">
              <span className="font-bold text-on-surface">{POS_MESSAGES.subtotal}</span>
              <span className="text-lg font-bold text-primary tabular-nums">
                {CURRENCY_SYMBOL}
                {formatCatalogPrice(subtotal)}
              </span>
            </div>
          </>
        )}
      </section>

      {cart.length > 0 && (
        <OrderCheckoutPanel
          items={cart.map(({ product, quantity }) => ({
            productId: product.id,
            name: product.name,
            quantity,
            prepTimeMinutes: product.prepTimeMinutes,
          }))}
          onOrderCreated={() => setIsOrderCreated(true)}
          onStartNewOrder={() => {
            setIsOrderCreated(false);
            clearCart();
          }}
        />
      )}
    </div>
  );
}
