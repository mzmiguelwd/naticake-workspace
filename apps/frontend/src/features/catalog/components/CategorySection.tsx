import { Plus } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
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
            <Button
              size="sm"
              variant="soft"
              icon={Plus}
              onClick={() => onCreateProduct(category.id)}
            >
              Producto
            </Button>
            <Button size="sm" variant="secondary" onClick={() => onEditCategory(category)}>
              Editar
            </Button>
            <Button size="sm" variant="dangerGhost" onClick={() => onDeleteCategory(category.id)}>
              Eliminar
            </Button>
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
