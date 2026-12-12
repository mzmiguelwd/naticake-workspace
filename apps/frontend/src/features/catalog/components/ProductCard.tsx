import { ImageOff, MessageCircle, Pencil, Power, Store, Trash2 } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import type { Product } from '../catalog.types';
import { formatCatalogPrice } from '../catalog.utils';
import { CATALOG_VIEW_MESSAGES } from '../catalog.constants';
import { CURRENCY_SYMBOL } from '../../../utils/currency';

type ProductCardProps = {
  product: Product;
  canManage: boolean;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onToggle: (product: Product) => void;
};

const M = CATALOG_VIEW_MESSAGES.product;

/**
 * A product: photo, status, description, price, the channels it is sold on and, for
 * managers, edit, activate and delete.
 */
export function ProductCard({
  product,
  canManage,
  onEdit,
  onDelete,
  onToggle,
}: Readonly<ProductCardProps>) {
  // Two independent states: active (sold at all) and channel (WhatsApp or store only).
  const ChannelIcon = product.availableOnWhatsApp ? MessageCircle : Store;
  const cardStyle = product.isActive
    ? 'border-surface-variant/25 bg-surface shadow-sm'
    : 'border-dashed border-surface-variant/40 bg-surface-container-low/60';

  return (
    <article className={`rounded-xl border p-3 transition-colors duration-200 ${cardStyle}`}>
      <div
        className={`flex gap-3 transition-opacity duration-200 ${product.isActive ? '' : 'opacity-75'}`}
      >
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-variant/20">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover ${product.isActive ? '' : 'grayscale'}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-on-surface-variant/70">
              <ImageOff className="h-4 w-4" aria-hidden="true" />
              <span className="text-[10px] font-semibold">{M.noPhoto}</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-sm font-bold text-on-surface">{product.name}</h3>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                product.isActive
                  ? 'border border-tertiary/20 bg-tertiary/10 text-tertiary'
                  : 'border border-error/20 bg-error/10 text-error'
              }`}
            >
              {product.isActive ? M.active : M.inactive}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">
            {product.description || M.noDescription}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-bold tabular-nums text-primary">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(Number(product.price))}
            </span>
            <span
              title={product.availableOnWhatsApp ? M.whatsAppHint : M.storeOnlyHint}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                product.availableOnWhatsApp
                  ? 'border-secondary/20 bg-secondary/10 text-secondary'
                  : 'border-surface-variant/40 bg-surface-container-high text-on-surface-variant'
              }`}
            >
              <ChannelIcon className="h-3 w-3" aria-hidden="true" />
              {product.availableOnWhatsApp ? M.whatsApp : M.storeOnly}
            </span>
          </div>
        </div>
      </div>

      {canManage && (
        <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-surface-variant/20 pt-3">
          <Button size="sm" variant="secondary" icon={Pencil} onClick={() => onEdit(product)}>
            {M.edit}
          </Button>
          <Button
            size="sm"
            variant={product.isActive ? 'dangerGhost' : 'soft'}
            icon={Power}
            onClick={() => onToggle(product)}
          >
            {product.isActive ? M.deactivate : M.activate}
          </Button>
          <Button size="sm" variant="dangerGhost" icon={Trash2} onClick={() => onDelete(product)}>
            {M.remove}
          </Button>
        </div>
      )}
    </article>
  );
}
