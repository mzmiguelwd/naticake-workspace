import { PlusCircle } from "lucide-react";
import type { QuickProduct } from "../../../types/index";

interface Props {
  product: QuickProduct;
  onAdd: (product: QuickProduct) => void;
}

export function QuickProductCard({ product, onAdd }: Props) {
  return (
    <div
      className="cursor-pointer bg-surface-container-lowest p-2.5 rounded-xl shadow-sm flex flex-col justify-between active:scale-[0.98] transition-all"
      onClick={() => onAdd(product)}
    >
      <div className="flex items-start justify-between gap-1 mb-2">
        <img
          className="w-12 h-12 rounded-lg object-cover flex-shrink-0 bg-surface-container"
          src={product.img}
          alt={product.name}
        />
        <span
          className={`font-label-sm text-label-sm px-1.5 py-0.5 rounded ${product.tagColor || "bg-surface-container-high text-on-surface-variant"} font-medium`}
        >
          {product.tag}
        </span>
      </div>
      <div>
        <p className="font-body-md-bold text-body-md-bold text-on-surface leading-snug line-clamp-1">
          {product.name}
        </p>
        <div className="flex items-center justify-between mt-1">
          <span className="font-headline-sm text-headline-sm text-primary font-bold">
            ${product.price.toLocaleString("es-CL")}
          </span>
          <PlusCircle className="text-primary w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
