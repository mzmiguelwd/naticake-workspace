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
    <section className="rounded-2xl border border-primary/30 bg-surface-container-lowest p-6 shadow-sm flex flex-col justify-center h-full">
      <h2 className="text-xl font-display font-bold text-primary text-center">
        ¡Pedido Registrado!
      </h2>
      <div className="text-center mt-4 mb-2">
        <p className="text-sm text-on-surface-variant font-medium">Número de orden</p>
        <p className="text-4xl font-black text-on-surface mt-1">#{order.orderNumber}</p>
      </div>
      <div className="mt-6 space-y-3 border-t border-surface-variant/30 pt-5 text-sm bg-surface/50 p-4 rounded-xl">
        <div className="flex justify-between font-medium">
          <span className="text-on-surface-variant">Subtotal</span>
          <span className="text-on-surface">{formatPrice(order.subtotal)}</span>
        </div>
        <div className="flex justify-between font-medium">
          <span className="text-on-surface-variant">Domicilio</span>
          <span className="text-on-surface">{formatPrice(order.deliveryFee)}</span>
        </div>
        <div className="flex justify-between text-lg pt-2 border-t border-surface-variant/20">
          <span className="font-bold text-on-surface">Total pagado</span>
          <strong className="text-primary font-black">{formatPrice(order.total)}</strong>
        </div>
      </div>
      <p className="mt-4 text-sm text-center font-semibold text-on-surface-variant bg-surface-variant/20 py-2 rounded-lg">
        {isImmediate
          ? '⚡ Entrega inmediata (Mostrador)'
          : `🕒 Programado: ${new Date(order.scheduledFor).toLocaleString('es-CO')}`}
      </p>
      <button
        type="button"
        onClick={onNewOrder}
        className="mt-6 w-full rounded-xl bg-primary px-4 py-3.5 text-sm font-bold text-on-primary transition-transform active:scale-95 shadow-sm"
      >
        Nuevo pedido
      </button>
    </section>
  );
}
