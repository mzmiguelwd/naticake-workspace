import { Clock, Zap } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import type { CreatedOrder } from '../../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../../pos.constants';

interface CheckoutSuccessProps {
  order: CreatedOrder;
  isImmediate: boolean;
  onNewOrder: () => void;
}

export function CheckoutSuccess({
  order,
  isImmediate,
  onNewOrder,
}: Readonly<CheckoutSuccessProps>) {
  const formatPrice = (val: number) => `${CURRENCY_SYMBOL}${formatCatalogPrice(val)}`;

  return (
    <section className="flex h-full flex-col justify-center rounded-2xl border border-primary/30 bg-surface-container-lowest p-6 shadow-sm">
      <h2 className="text-center font-display text-xl font-bold text-primary">
        ¡Pedido registrado!
      </h2>

      <div className="mb-2 mt-4 text-center">
        <p className="text-sm font-medium text-on-surface-variant">Número de orden</p>
        <p className="mt-1 text-4xl font-black text-on-surface">#{order.orderNumber}</p>
      </div>

      <div className="mt-6 space-y-3 rounded-xl border-t border-surface-variant/30 bg-surface/50 p-4 pt-5 text-sm">
        <div className="flex justify-between font-medium">
          <span className="text-on-surface-variant">Subtotal</span>
          <span className="text-on-surface">{formatPrice(order.subtotal)}</span>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between gap-2 font-medium text-primary">
            <span className="truncate">
              Descuento{order.discountReason ? ` (${order.discountReason})` : ''}
            </span>
            <span className="shrink-0">-{formatPrice(order.discount)}</span>
          </div>
        )}
        <div className="flex justify-between font-medium">
          <span className="text-on-surface-variant">Domicilio</span>
          <span className="text-on-surface">{formatPrice(order.deliveryFee)}</span>
        </div>
        <div className="flex justify-between border-t border-surface-variant/20 pt-2 text-lg">
          <span className="font-bold text-on-surface">Total</span>
          <strong className="font-black text-primary">{formatPrice(order.total)}</strong>
        </div>
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 rounded-lg bg-surface-container-high/60 py-2 text-center text-sm font-semibold text-on-surface-variant">
        {isImmediate ? (
          <>
            <Zap className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Entrega inmediata (mostrador)</span>
          </>
        ) : (
          <>
            <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Programado: {new Date(order.scheduledFor).toLocaleString('es-CO')}</span>
          </>
        )}
      </p>

      <Button onClick={onNewOrder} className="mt-6 h-12 w-full">
        Nuevo pedido
      </Button>
    </section>
  );
}
