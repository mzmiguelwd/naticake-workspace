import { useEffect, useMemo, useState } from 'react';
import { PackageSearch, Search } from 'lucide-react';

import { ErrorState } from '../../../components/ui/states/ErrorState';
import { catalogApi, type MenuProduct } from '../../catalog/catalogApi';
import { formatCatalogPrice } from '../../catalog/catalogFormat';

export function LiveCheckoutTab() {
  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadMenu() {
      setLoading(true);
      setError(null);
      try {
        const menu = await catalogApi.getMenu();
        if (active) setProducts(menu);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el menú.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadMenu();
    return () => {
      active = false;
    };
  }, [retryKey]);

  const categories = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase();
    const visibleProducts = query
      ? products.filter((product) => product.name.toLocaleLowerCase().includes(query))
      : products;
    const grouped = new Map<number, { name: string; products: MenuProduct[] }>();

    for (const product of visibleProducts) {
      const category = grouped.get(product.category.id) ?? {
        name: product.category.name,
        products: [],
      };
      category.products.push(product);
      grouped.set(product.category.id, category);
    }

    return [...grouped.entries()].map(([id, category]) => ({ id, ...category }));
  }, [products, searchTerm]);

  if (loading) {
    return (
      <div className="px-4 py-4">
        <div className="mb-4 grid grid-cols-2 gap-4">
          {Array.from({ length: 4 }, (_, index) => (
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

  if (error) {
    return (
      <div className="px-4 py-4">
        <ErrorState message={error} onRetry={() => setRetryKey((current) => current + 1)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-left-2 duration-300">
      <div className="px-4 py-2">
        <div className="relative flex items-center bg-surface-variant/20 rounded-2xl border border-surface-variant/30">
          <Search className="text-on-surface-variant/70 ml-3.5 w-5 h-5" />
          <input
            className="w-full bg-transparent py-3 pl-2.5 pr-4 text-sm placeholder:text-on-surface-variant/60 focus:outline-none"
            aria-label="Buscar productos del menú"
            placeholder="Buscar producto..."
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="mx-4 mt-4 flex flex-col items-center gap-2 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest px-6 py-10 text-center">
          <PackageSearch className="h-8 w-8 text-on-surface-variant" aria-hidden="true" />
          <p className="font-semibold text-on-surface">
            {products.length === 0
              ? 'No hay productos disponibles. Avisa al administrador'
              : 'No se encontraron productos.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6 px-4 pb-6">
          {categories.map((category) => (
            <section key={category.id} aria-labelledby={`menu-category-${category.id}`}>
              <h2
                id={`menu-category-${category.id}`}
                className="mb-3 text-sm font-bold uppercase tracking-wider text-on-surface-variant"
              >
                {category.name}
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {category.products.map((product) => (
                  <article
                    key={product.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-3 shadow-sm"
                  >
                    <div className="mb-3 aspect-4/3 overflow-hidden rounded-xl bg-surface-variant/20">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-on-surface-variant/60">
                          <PackageSearch className="h-8 w-8" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <h3 className="text-sm font-bold leading-tight text-on-surface">
                      {product.name}
                    </h3>
                    {product.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">
                        {product.description}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-on-surface-variant">
                      Preparación: {product.prepTimeMinutes} min
                    </p>
                    <p className="mt-auto pt-3 text-base font-bold leading-none text-primary">
                      ${formatCatalogPrice(product.price)}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
