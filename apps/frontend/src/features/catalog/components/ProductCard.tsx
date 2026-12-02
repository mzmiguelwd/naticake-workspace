import { Pencil, Power, Trash2 } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import type { Product } from '../catalog.types';
import { formatCatalogPrice } from '../catalog.utils';

type ProductCardProps = {
  product: Product;
  canManage: boolean;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onToggle: (product: Product) => void;
};

export function ProductCard({
  product,
  canManage,
  onEdit,
  onDelete,
  onToggle,
}: Readonly<ProductCardProps>) {
  return (
    <article className="rounded-xl border border-surface-variant/20 bg-surface p-3 shadow-sm">
      <div className="flex gap-3">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-variant/20">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover ${product.isActive ? '' : 'opacity-60 grayscale'}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase text-on-surface-variant">
              Sin imagen
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={`truncate text-sm font-bold ${product.isActive ? 'text-on-surface' : 'text-on-surface-variant'}`}
            >
              {product.name}
            </h3>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                product.isActive
                  ? 'border border-tertiary/20 bg-tertiary/10 text-tertiary'
                  : 'border border-surface-variant/40 bg-surface-variant/20 text-on-surface-variant'
              }`}
            >
              {product.isActive ? 'Activo' : 'Inactivo'}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">
            {product.description || 'Sin descripción'}
          </p>
          <div className="mt-2">
            <span className="text-sm font-bold tabular-nums text-primary">
              ${formatCatalogPrice(Number(product.price))}
            </span>
          </div>
        </div>
      </div>

      {canManage && (
        <div className="mt-3 flex items-center gap-2 border-t border-surface-variant/20 pt-3">
          <Button
            size="sm"
            variant="secondary"
            icon={Power}
            onClick={() => onToggle(product)}
            className="flex-1"
          >
            {product.isActive ? 'Desactivar' : 'Activar'}
          </Button>
          <Button
            size="sm"
            variant="soft"
            icon={Pencil}
            onClick={() => onEdit(product)}
            className="flex-1"
          >
            Editar
          </Button>
          <button
            type="button"
            onClick={() => onDelete(product)}
            aria-label={`Eliminar ${product.name}`}
            className="shrink-0 rounded-lg p-2 text-error transition-colors hover:bg-error/10 active:scale-95"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </article>
  );
}
