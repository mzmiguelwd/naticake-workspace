import { ShoppingBasket } from "lucide-react";
import type { TopProduct } from "../../../types/index";

interface Props {
  product: TopProduct;
}

export function TopProductCard({ product }: Props) {
  const getBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-amber-400 text-amber-950"; // Oro
      case 2:
        return "bg-slate-300 text-slate-800"; // Plata
      case 3:
        return "bg-amber-700 text-surface-container-lowest"; // Bronce
      default:
        return "bg-surface-container-high text-on-surface-variant";
    }
  };

  const getBarColor = (rank: number) => {
    if (rank === 1) return "bg-primary";
    if (rank === 2) return "bg-primary/80";
    if (rank === 3) return "bg-primary/60";
    if (rank === 4) return "bg-primary/40";
    return "bg-primary/30";
  };

  return (
    <div className="bg-surface-container-lowest p-space-sm rounded-2xl shadow-sm flex flex-col gap-2">
      <div className="flex items-center justify-between gap-space-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex-shrink-0">
            {product.isSpecial ? (
              <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary">
                <ShoppingBasket className="w-6 h-6" />
              </div>
            ) : (
              <img
                src={product.image}
                alt={product.name}
                className="w-12 h-12 rounded-xl object-cover shadow-sm"
              />
            )}
            <span
              className={`absolute -top-1 -left-1 w-5 h-5 rounded-full ${getBadgeColor(product.rank)} font-label-sm text-[10px] font-bold flex items-center justify-center shadow-xs`}
            >
              {product.rank}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="font-body-md-bold text-on-surface truncate">
              {product.name}
            </h3>
            <span className="font-label-sm text-on-surface-variant block truncate">
              {product.unitsSold} unidades despachadas
            </span>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <span className="font-body-lg-bold text-on-surface block leading-tight">
            ${product.revenue.toLocaleString("es-CL")}
          </span>
          <span className="font-label-sm text-[11px] text-tertiary font-semibold">
            {product.catalogShare}% del catálogo
          </span>
        </div>
      </div>
      <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
        <div
          className={`${getBarColor(product.rank)} h-full rounded-full`}
          style={{ width: `${product.catalogShare * 2}%` }}
        ></div>
      </div>
    </div>
  );
}
