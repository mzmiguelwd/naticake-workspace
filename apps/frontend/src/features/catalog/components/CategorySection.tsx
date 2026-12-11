import { Pencil, Plus, Trash2 } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import type { Category, Product } from '../catalog.types';
import { ProductCard } from './ProductCard';
import { CATALOG_VIEW_MESSAGES } from '../catalog.constants';

type CategorySectionProps = {
  category: Category;
  products: Product[];
  canManage: boolean;
  onCreateProduct: (categoryId: number) => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (category: Category) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onToggleProduct: (product: Product) => void;
};

const M = CATALOG_VIEW_MESSAGES.section;

/** A category with its products and, for admins, add product, edit and delete. */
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
    <section className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-lg font-bold text-on-surface">{category.name}</h2>
          <span className="shrink-0 rounded-full bg-surface-variant/25 px-2 py-0.5 text-xs font-semibold tabular-nums text-on-surface-variant">
            {products.length}
          </span>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="soft"
              icon={Plus}
              onClick={() => onCreateProduct(category.id)}
            >
              {M.addProduct}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={Pencil}
              onClick={() => onEditCategory(category)}
            >
              {M.edit}
            </Button>
            <Button
              size="sm"
              variant="dangerGhost"
              icon={Trash2}
              onClick={() => onDeleteCategory(category)}
            >
              {M.remove}
            </Button>
          </div>
        )}
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-surface-variant/40 p-4 text-sm text-on-surface-variant">
          {M.empty}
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
