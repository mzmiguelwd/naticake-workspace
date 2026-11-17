import { Plus } from 'lucide-react';
import type { Category, Product } from '../catalog.types';
import { ProductCard } from './ProductCard';

type CategorySectionProps = {
  category: Category;
  products: Product[];
  canManage: boolean;
  onCreateProduct: (categoryId: number) => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (categoryId: number) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onToggleProduct: (product: Product) => void;
};

export function CategorySection({
  category,
  products,
  canManage,
  onCreateProduct,
  onEditCategory,
  onDeleteCategory,
  onEditProduct,
  onDeleteProduct,
  onToggleProduct,
}: Readonly<CategorySectionProps>) {
  return (
    <section className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-3">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-on-surface">{category.name}</h2>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onCreateProduct(category.id)}
              className="flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-bold text-primary transition-transform active:scale-95"
            >
              <Plus className="h-3 w-3" />
              Producto
            </button>
            <button
              type="button"
              onClick={() => onEditCategory(category)}
              className="rounded-lg bg-surface-variant/20 px-2.5 py-1.5 text-xs font-bold text-on-surface transition-transform active:scale-95"
            >
              Editar
            </button>
            <button
              type="button"
              onClick={() => onDeleteCategory(category.id)}
              className="rounded-lg bg-error/10 px-2.5 py-1.5 text-xs font-bold text-error transition-transform active:scale-95"
            >
              Eliminar
            </button>
          </div>
        )}
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-surface-variant/40 p-4 text-sm text-on-surface-variant">
          No hay productos en esta categoría.
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              canManage={canManage}
              onEdit={onEditProduct}
              onDelete={onDeleteProduct}
              onToggle={onToggleProduct}
            />
          ))}
        </div>
      )}
    </section>
  );
}
