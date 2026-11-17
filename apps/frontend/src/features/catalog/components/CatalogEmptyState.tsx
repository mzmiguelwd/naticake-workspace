import { PackageSearch } from 'lucide-react';

type CatalogEmptyStateProps = {
  canManage: boolean;
  onCreateCategory: () => void;
  onCreateProduct: () => void;
};

export function CatalogEmptyState({
  canManage,
  onCreateCategory,
  onCreateProduct,
}: Readonly<CatalogEmptyStateProps>) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <PackageSearch className="mb-3 h-12 w-12 text-surface-variant" />
      <p className="font-bold text-on-surface">No hay productos</p>
      <p className="mt-1 text-sm text-on-surface-variant">
        {canManage
          ? 'Agrega tu primera categoría y producto al catálogo.'
          : 'El catálogo aún no tiene productos.'}
      </p>
      {canManage && (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onCreateCategory}
            className="rounded-xl border border-surface-variant px-3 py-2 text-sm font-medium"
          >
            Nueva categoría
          </button>
          <button
            type="button"
            onClick={onCreateProduct}
            className="rounded-xl bg-primary px-3 py-2 text-sm font-bold text-on-primary"
          >
            Nuevo producto
          </button>
        </div>
      )}
    </div>
  );
}
