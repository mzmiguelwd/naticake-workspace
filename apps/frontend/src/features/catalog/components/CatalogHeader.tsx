import { Plus } from 'lucide-react';

type CatalogHeaderProps = {
  productCount: number;
  canManage: boolean;
  onCreateCategory: () => void;
};

export function CatalogHeader({
  productCount,
  canManage,
  onCreateCategory,
}: Readonly<CatalogHeaderProps>) {
  const plural = productCount === 1 ? '' : 's';

  return (
    <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
      <div className="min-w-0">
        <h1 className="font-display text-xl font-bold leading-tight text-on-surface">
          {canManage ? 'Gestión de Catálogo' : 'Catálogo'}
        </h1>
        <p className="mt-0.5 text-xs font-medium text-on-surface-variant">
          {productCount} producto{plural} registrado{plural}
        </p>
      </div>
      {canManage && (
        <button
          onClick={onCreateCategory}
          className="flex items-center gap-1.5 rounded-xl border border-surface-variant/30 bg-surface-container px-4 py-2 text-sm font-bold text-on-surface shadow-sm transition-transform active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Categoría
        </button>
      )}
    </div>
  );
}
