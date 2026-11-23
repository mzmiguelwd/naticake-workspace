import { useState } from 'react';
import { PackageSearch, Search, ShoppingBag } from 'lucide-react';

import { ErrorState } from '../../../../components/ui/states/ErrorState';
import type { MenuProduct } from '../../../catalog/catalog.types';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL, MENU_SKELETON_CARDS, POS_MESSAGES } from '../../pos.constants';
import { useMenu, useMenuSections } from '../../pos.hooks';
import { CheckoutDialog } from './CheckoutDialog';
import { MenuProductCard } from './MenuProductCard';

const MAX_QUANTITY_PER_PRODUCT = 50;
const MAX_TOTAL_QUANTITY = 100;

export type CartLine = {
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
  const [isCartOpen, setIsCartOpen] = useState(false);

  const products = data ?? [];
  const sections = useMenuSections(products, search);

  const addProduct = (product: MenuProduct) => {
    setCart((current) => {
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
    setCart((current) => current.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => setCart([]);

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);

  if (isLoading && !data) return <MenuSkeleton />;
  if (error) {
    return (
      <div className="px-4 py-4">
        <ErrorState message={error.message} onRetry={retry} />
      </div>
    );
  }

  return (
    <div className="relative flex flex-col pb-24 animate-in fade-in slide-in-from-left-2 duration-300">
      {/* Product search */}
      <div className="px-4 py-2">
        <div className="relative flex items-center rounded-2xl border border-surface-variant/30 bg-surface-container-lowest shadow-sm transition-all focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
          <Search
            className="absolute ml-3.5 h-5 w-5 text-on-surface-variant/70"
            aria-hidden="true"
          />
          <input
            className="w-full bg-transparent py-3 pl-11 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
            aria-label={POS_MESSAGES.searchLabel}
            placeholder={POS_MESSAGES.searchPlaceholder}
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {/* Product catalog */}
      {sections.length === 0 ? (
        <div className="mx-4 mt-4 flex flex-col items-center gap-2 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest px-6 py-10 text-center">
          <PackageSearch className="h-8 w-8 text-on-surface-variant/60" aria-hidden="true" />
          <p className="font-bold text-on-surface">
            {products.length === 0 ? POS_MESSAGES.emptyMenu : POS_MESSAGES.noResults}
          </p>
        </div>
      ) : (
        <div className="mt-2 space-y-6 px-4 pb-6">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={`menu-category-${section.id}`}>
              <h2
                id={`menu-category-${section.id}`}
                className="mb-3 text-sm font-bold uppercase tracking-wider text-on-surface-variant/80"
              >
                {section.name}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {section.products.map((product) => (
                  <MenuProductCard key={product.id} product={product} onAdd={addProduct} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Floating cart button */}
      {totalItems > 0 && !isCartOpen && (
        <div className="fixed bottom-22 left-0 right-0 z-40 px-4 animate-in slide-in-from-bottom-5">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-primary px-5 py-4 font-bold text-on-primary shadow-xl shadow-primary/20 transition-transform active:scale-95"
          >
            <span className="flex items-center gap-2.5">
              <span className="relative flex items-center justify-center">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                <span className="absolute -right-2 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-on-primary text-[10px] leading-none text-primary">
                  {totalItems}
                </span>
              </span>
              <span>Ver pedido</span>
            </span>
            <span className="text-base tracking-wide">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(subtotal)}
            </span>
          </button>
        </div>
      )}

      {/* Checkout dialog */}
      {isCartOpen && (
        <CheckoutDialog
          cart={cart}
          subtotal={subtotal}
          onChangeQuantity={changeQuantity}
          onRemoveProduct={removeProduct}
          onClearCart={clearCart}
          onClose={() => setIsCartOpen(false)}
          onOrderCreated={() => {
            setIsCartOpen(false);
            clearCart();
          }}
        />
      )}
    </div>
  );
}
