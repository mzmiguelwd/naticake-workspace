import { Bike, Check, Eye, ShoppingBag, X } from 'lucide-react';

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

/** One order of the customer that still owes money: its proof, if any, and the decision. */
export function TransferOrderItem({
  order,
  onView,
  onConfirm,
  onReject,
}: Readonly<TransferOrderItemProps>) {
  const proof = order.proofs[0];
  const DeliveryIcon = order.deliveryMethod === 'DELIVERY' ? Bike : ShoppingBag;

  return (
    <li className="rounded-2xl bg-surface-container-lowest p-3 ring-1 ring-surface-variant/25">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-black tabular-nums text-on-surface">
            {formatOrderNumber({ orderNumber: order.orderNumber, isTest: order.isTest })}
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                proof
                  ? 'bg-primary/10 text-primary'
                  : 'bg-surface-container-high text-on-surface-variant'
              }`}
            >
              {proof ? M.proofWaiting : M.noProof}
            </span>
          </p>
          {/* Each piece keeps together, so a narrow screen wraps between them, never inside. */}
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-on-surface-variant">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <DeliveryIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {order.deliveryMethod === 'DELIVERY' ? M.delivery : M.pickup}
            </span>
            <span className="whitespace-nowrap">
              {M.scheduled(formatBogotaShortDateTime(order.scheduledFor))}
            </span>
          </p>
          {!proof && order.paymentDueAt && (
            <p className="mt-0.5 text-xs font-medium text-amber-800">
              {M.dueAt(formatBogotaTime(order.paymentDueAt))}
            </p>
          )}
        </div>
        <p className="shrink-0 text-sm font-black tabular-nums text-primary">
          {M.balance(formatAmount(order.balance))}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {proof && (
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={Eye}
              onClick={() => onView(proof.paymentId)}
            >
              {M.view}
            </Button>
            <Button
              size="sm"
              variant="dangerGhost"
              icon={X}
              onClick={() => onReject(proof.paymentId)}
            >
              {M.reject}
            </Button>
          </>
        )}
        <Button size="sm" icon={Check} onClick={() => onConfirm(order)}>
          {M.confirm}
        </Button>
      </div>
    </li>
  );
}
