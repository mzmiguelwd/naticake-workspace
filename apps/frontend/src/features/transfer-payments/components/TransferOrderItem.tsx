import { Bike, CalendarClock, Check, Eye, ShoppingBag, X } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { formatBogotaShortDateTime, formatBogotaTime } from '../../../utils/date';
import { formatAmount, formatOrderNumber } from '../../orders/orders.utils';
import { TRANSFERS_MESSAGES as M } from '../transfer-payments.constants';
import type { TransferOrder } from '../transfer-payments.types';

interface TransferOrderItemProps {
  order: TransferOrder;
  onView: (paymentId: string) => void;
  onConfirm: (order: TransferOrder) => void;
  onReject: (paymentId: string) => void;
}

/**
 * One order of the customer that still owes money. Layout: order and balance on top, its state
 * and logistics below, then the decision: Confirmar pago always full width, Ver and Rechazar
 * side by side when a proof waits.
 */
export function TransferOrderItem({
  order,
  onView,
  onConfirm,
  onReject,
}: Readonly<TransferOrderItemProps>) {
  const proof = order.proofs[0];
  const DeliveryIcon = order.deliveryMethod === 'DELIVERY' ? Bike : ShoppingBag;

  return (
    <li className="rounded-2xl bg-surface-container-lowest p-3.5 shadow-sm ring-1 ring-surface-variant/20">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-black tabular-nums leading-tight text-on-surface">
            {formatOrderNumber({ orderNumber: order.orderNumber, isTest: order.isTest })}
          </p>
          <span
            className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              proof
                ? 'bg-primary/10 text-primary'
                : 'bg-surface-container-high text-on-surface-variant'
            }`}
          >
            {proof ? M.proofWaiting : M.noProof}
          </span>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            {M.balanceLabel}
          </p>
          <p className="text-base font-black tabular-nums leading-tight text-primary">
            {formatAmount(order.balance)}
          </p>
        </div>
      </div>

      <ul className="mt-3 space-y-1 text-xs text-on-surface-variant">
        <li className="flex items-center gap-1.5">
          <DeliveryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {order.deliveryMethod === 'DELIVERY' ? M.delivery : M.pickup}
        </li>
        <li className="flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {M.scheduled(formatBogotaShortDateTime(order.scheduledFor))}
        </li>
        {!proof && order.paymentDueAt && (
          <li className="font-medium text-amber-800">
            {M.dueAt(formatBogotaTime(order.paymentDueAt))}
          </li>
        )}
      </ul>

      <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-surface-variant/15 pt-3">
        {proof && (
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={Eye}
              className="w-full"
              onClick={() => onView(proof.paymentId)}
            >
              {M.view}
            </Button>
            <Button
              size="sm"
              variant="dangerGhost"
              icon={X}
              className="w-full"
              onClick={() => onReject(proof.paymentId)}
            >
              {M.reject}
            </Button>
          </>
        )}
        <Button
          size="sm"
          icon={Check}
          className="col-span-2 w-full"
          onClick={() => onConfirm(order)}
        >
          {M.confirm}
        </Button>
      </div>
    </li>
  );
}
