import { Bike, Check, Eye, Phone, ShoppingBag, User, X } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { formatBogotaTime, formatDateTime } from '../../../utils/date';
import { formatAmount, formatOrderNumber } from '../../orders/orders.utils';
import { PROOFS_MESSAGES as M } from '../transfer-payments.constants';
import type { PendingProof } from '../transfer-payments.types';

interface ProofCardProps {
  proof: PendingProof;
  onView: (proof: PendingProof) => void;
  onConfirm: (proof: PendingProof) => void;
  onReject: (proof: PendingProof) => void;
}

/** One proof waiting for review: who sent it, for which order, how much, and the actions. */
export function ProofCard({ proof, onView, onConfirm, onReject }: Readonly<ProofCardProps>) {
  const { order } = proof;
  const DeliveryIcon = order.deliveryMethod === 'DELIVERY' ? Bike : ShoppingBag;

  return (
    <article className="rounded-2xl border border-surface-variant/25 bg-surface p-4 shadow-sm">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-base font-black tabular-nums text-on-surface">
            {formatOrderNumber(order)}
            {order.isTest && (
              <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-[11px] font-bold text-secondary">
                {M.testBadge}
              </span>
            )}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-on-surface">
            <User className="h-3.5 w-3.5 shrink-0 text-on-surface-variant" aria-hidden="true" />
            <span className="truncate">{order.customerName ?? M.noName}</span>
          </p>
          {order.customerPhone && (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums text-on-surface-variant">
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {order.customerPhone}
            </p>
          )}
        </div>
        <span className="shrink-0 text-xs text-on-surface-variant">
          {M.sent(formatBogotaTime(proof.createdAt))}
        </span>
      </header>

      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-on-surface-variant">
        <span className="inline-flex items-center gap-1">
          <DeliveryIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {order.deliveryMethod === 'DELIVERY' ? M.delivery : M.pickup}
        </span>
        <span aria-hidden="true">·</span>
        <span>{M.scheduled(formatDateTime(order.scheduledFor))}</span>
      </p>

      <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-surface-container-low/60 p-3 text-center tabular-nums">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            {M.claimed}
          </dt>
          <dd className="mt-0.5 text-sm font-black text-on-surface">
            {formatAmount(proof.amount)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
            {M.balance}
          </dt>
          <dd className="mt-0.5 text-sm font-black text-primary">{formatAmount(order.balance)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-surface-variant/20 pt-3">
        <Button size="sm" variant="secondary" icon={Eye} onClick={() => onView(proof)}>
          {M.view}
        </Button>
        <Button size="sm" variant="dangerGhost" icon={X} onClick={() => onReject(proof)}>
          {M.reject}
        </Button>
        <Button size="sm" icon={Check} onClick={() => onConfirm(proof)}>
          {M.confirm}
        </Button>
      </div>
    </article>
  );
}
