import { ShoppingBasket } from 'lucide-react';

import type { TopProduct } from '../metrics.types';
import { formatCurrency } from '../../../utils/currency';

interface Props {
  product: TopProduct;
}

export function TopProductCard({ product }: Readonly<Props>) {
  const getBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-amber-400 text-amber-950'; // Oro
      case 2:
        return 'bg-slate-300 text-slate-800'; // Plata
      case 3:
        return 'bg-amber-700 text-white'; // Bronce
      default:
        return 'bg-surface-variant/40 text-on-surface-variant';
    }
  };

  const getBarColor = (rank: number) => {
    if (rank === 1) return 'bg-primary';
    if (rank === 2) return 'bg-primary/80';
    if (rank === 3) return 'bg-primary/60';
    return 'bg-primary/40';
  };

  return (
    <div className="bg-surface-container-lowest p-3 rounded-2xl shadow-sm border border-surface-variant/20 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            {product.isSpecial ? (
              <div className="w-12 h-12 rounded-xl bg-surface-variant/20 flex items-center justify-center text-primary border border-surface-variant/30">
                <ShoppingBasket className="w-5 h-5" />
              </div>
            ) : (
              <img
                src={product.image}
                alt={product.name}
                className="w-12 h-12 rounded-xl object-cover border border-surface-variant/20"
              />
            )}
            <span
              className={`absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full ${getBadgeColor(product.rank)} text-[10px] font-bold flex items-center justify-center ring-2 ring-surface`}
            >
              {product.rank}
            </span>
          </div>
          <div className="min-w-0 flex flex-col justify-center">
            <h3 className="text-sm font-bold text-on-surface truncate leading-tight mb-0.5">
              {product.name}
            </h3>
            <span className="text-[11px] text-on-surface-variant font-medium block truncate">
              {product.unitsSold} unds. despachadas
            </span>
          </div>
        </div>
        <div className="text-right shrink-0 flex flex-col justify-center">
          <span className="text-sm font-bold text-on-surface block leading-tight mb-0.5">
            {formatCurrency(product.revenue)}
          </span>
          <span className="text-[10px] text-tertiary font-bold">{product.catalogShare}% total</span>
        </div>
      </div>

      {/* Barra de Progreso */}
      <div className="w-full bg-surface-variant/20 h-1.5 rounded-full overflow-hidden">
        <div
          className={`${getBarColor(product.rank)} h-full rounded-full`}
          style={{ width: `${product.catalogShare * 2}%` }}
        ></div>
      </div>
    </div>
  );
}
