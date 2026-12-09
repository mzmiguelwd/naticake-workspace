import { ReceiptText } from 'lucide-react';

import { formatCurrency } from '../../../utils/currency';

interface EditOrderSummaryProps {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  nextTotal: number;
  confirmedPaid: number;
  isBelowPaid: boolean;
}

/** Where the checkout shows the payment: the new total against what was already paid. */
export function EditOrderSummary({
  subtotal,
  discount,
  deliveryFee,
  nextTotal,
  confirmedPaid,
  isBelowPaid,
}: Readonly<EditOrderSummaryProps>) {
  const nextBalance = Math.max(0, Math.round((nextTotal - confirmedPaid) * 100) / 100);

  return (
    <section className="space-y-2 rounded-xl border border-surface-variant/25 bg-surface-container-low/60 p-4 text-sm tabular-nums">
      <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
        <ReceiptText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Resumen del pedido
      </h3>

      {(discount > 0 || deliveryFee > 0) && (
        <div className="flex items-center justify-between text-xs text-on-surface-variant">
          <span>Subtotal</span>
          <span className="font-semibold text-on-surface">{formatCurrency(subtotal)}</span>
        </div>
      )}

      {discount > 0 && (
        <div className="flex items-center justify-between gap-2 text-xs text-primary">
          <span className="truncate font-semibold">Descuento</span>
          <span className="shrink-0 font-bold">-{formatCurrency(discount)}</span>
        </div>
      )}

      {deliveryFee > 0 && (
        <div className="flex items-center justify-between text-xs text-on-surface-variant">
          <span>Domicilio</span>
          <span className="font-semibold text-on-surface">{formatCurrency(deliveryFee)}</span>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-surface-variant/20 pt-2 text-base font-black text-on-surface">
        <span>Nuevo total</span>
        <span>{formatCurrency(nextTotal)}</span>
      </div>

      {confirmedPaid > 0 && (
        <>
          <div className="flex items-center justify-between text-xs text-on-surface-variant">
            <span>Abonado</span>
            <span className="font-semibold text-on-surface">{formatCurrency(confirmedPaid)}</span>
          </div>
          {isBelowPaid && (
            <div className="flex items-center justify-between text-xs font-bold text-amber-800">
              <span>A devolver</span>
              <span>{formatCurrency(confirmedPaid - nextTotal)}</span>
            </div>
          )}
          {!isBelowPaid && (
            <div className="flex items-center justify-between text-xs text-on-surface-variant">
              <span>Saldo pendiente</span>
              <span
                className={`font-bold ${nextBalance > 0 ? 'text-primary' : 'text-on-surface-variant'}`}
              >
                {formatCurrency(nextBalance)}
              </span>
            </div>
          )}
        </>
      )}
    </section>
  );
}
