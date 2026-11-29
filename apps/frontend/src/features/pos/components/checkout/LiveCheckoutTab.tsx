import { useState } from 'react';
import { PackageSearch, ShoppingBag } from 'lucide-react';

import { SearchInput } from '../../../../components/ui/SearchInput';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import type { MenuProduct } from '../../../catalog/catalog.types';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL, MENU_SKELETON_CARDS, POS_MESSAGES } from '../../pos.constants';
import { useMenu, useMenuSections } from '../../pos.hooks';
import { CheckoutDialog } from './CheckoutDialog';
import { MenuProductCard } from './MenuProductCard';
import { visibleNavigation } from '../../../../routes/navigation';
import { useAuthStore } from '../../../auth/auth.store';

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
            <div className="mb-3 aspect-4/3 rounded-xl bg-surface-container-high/60" />
            <div className="mb-2 h-3 w-1/3 rounded bg-surface-container-high/60" />
            <div className="mb-3 h-4 w-3/4 rounded bg-surface-container-high/60" />
            <div className="h-4 w-1/2 rounded bg-surface-container-high/60" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function LiveCheckoutTab() {
  const { data, isLoading, error, retry } = useMenu();
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | number | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const auth = useAuthStore();
  const hasBottomNav = visibleNavigation(auth, 'bottom').length > 1;

  const products = data ?? [];
  // Derive category chips in the same order as the unfiltered menu sections.
  const allSections = useMenuSections(products, '');
  const filteredSections = useMenuSections(products, search);
  const visibleSections =
    selectedCategoryId === null
      ? filteredSections
      : filteredSections.filter((section) => section.id === selectedCategoryId);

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
      <div className="space-y-2.5 px-4 py-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={POS_MESSAGES.searchPlaceholder}
          ariaLabel={POS_MESSAGES.searchLabel}
        />

        {allSections.length > 1 && (
          <fieldset
            aria-label="Filtrar por categoría"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              aria-pressed={selectedCategoryId === null}
              onClick={() => setSelectedCategoryId(null)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors active:scale-95 ${
                selectedCategoryId === null
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:border-primary/40 hover:text-on-surface'
              }`}
            >
              Todas
            </button>

            {allSections.map((section) => {
              const isSelected = selectedCategoryId === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCategoryId(isSelected ? null : section.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors active:scale-95 ${
                    isSelected
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:border-primary/40 hover:text-on-surface'
                  }`}
                >
                  {section.name}
                </button>
              );
            })}
          </fieldset>
        )}
      </div>

      {visibleSections.length === 0 ? (
        <div className="mt-4 px-4">
          <EmptyState
            icon={PackageSearch}
            title={products.length === 0 ? POS_MESSAGES.emptyMenu : POS_MESSAGES.noResults}
          />
        </div>
      ) : (
        <div className="mt-2 space-y-6 px-4 pb-6">
          {visibleSections.map((section) => (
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

      {totalItems > 0 && !isCartOpen && (
        <div
          className={`fixed ${hasBottomNav ? 'bottom-20' : 'bottom-4'} left-0 right-0 z-40 px-4 animate-in slide-in-from-bottom-5`}
        >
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
