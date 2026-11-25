import { CheckCircle2, Pencil, Trash2 } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import type { Product } from '../catalog.types';
import { formatCatalogPrice } from '../catalog.utils';

type ProductCardProps = {
  product: Product;
  canManage: boolean;
  onEdit: (product: Product) => void;
  onDelete: (productId: string) => void;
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
              className={`h-full w-full object-cover ${product.isActive ? '' : 'opacity-60 grayscale'}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase text-on-surface-variant">
              Sin imagen
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3
            className={`truncate text-sm font-bold ${product.isActive ? 'text-on-surface' : 'text-on-surface-variant'}`}
          >
            {product.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-[11px] text-on-surface-variant">
            {product.description || 'Sin descripción'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-bold text-primary">
              ${formatCatalogPrice(Number(product.price))}
            </span>
            {product.isActive ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-tertiary">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Activo
              </span>
            ) : (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant">
                Inactivo
              </span>
            )}
          </div>
        </div>
      </div>

      {canManage && (
        <div className="mt-3 flex items-center gap-2 border-t border-surface-variant/20 pt-3">
          <Button
            size="sm"
            variant="secondary"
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
            onClick={() => onDelete(product.id)}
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
