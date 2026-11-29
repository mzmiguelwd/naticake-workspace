import { CheckCircle2 } from 'lucide-react';

import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../../pos.constants';

interface BulkSuccessBannerProps {
  orderNumber: number;
  total: number;
  onDismiss: () => void;
}

export function BulkSuccessBanner({
  orderNumber,
  total,
  onDismiss,
}: Readonly<BulkSuccessBannerProps>) {
  return (
    <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-300/70 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
        <p className="font-medium">
          Lote registrado como <strong>#{orderNumber}</strong> por{' '}
          <strong>
            {CURRENCY_SYMBOL}
            {formatCatalogPrice(total)}
          </strong>
          .
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 text-xs font-bold text-emerald-800 underline"
      >
        Cerrar
      </button>
    </div>
  );
}
