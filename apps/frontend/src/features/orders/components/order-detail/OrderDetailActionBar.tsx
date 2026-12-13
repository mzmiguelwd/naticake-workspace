import { Ban, Banknote, PackageCheck, Pencil } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { ORDER_ACTION_MESSAGES, ORDER_DETAIL_MESSAGES } from '../../orders.constants';
import type { OrderDetailActions } from '../../orders.utils';

interface OrderDetailActionBarProps {
  actions: OrderDetailActions;
  onPay: () => void;
  onDeliver: () => void;
  onEdit: () => void;
  onCancel: () => void;
}

/** Day-to-day actions first (collect, deliver); admin ones (edit, cancel) below on phones. */
export function OrderDetailActionBar({
  actions,
  onPay,
  onDeliver,
  onEdit,
  onCancel,
}: Readonly<OrderDetailActionBarProps>) {
  const hasOperational = actions.canPay || actions.canDeliver;
  const hasAdmin = actions.canEdit || actions.canCancel;
  if (!hasOperational && !hasAdmin) return null;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-surface-variant/20 bg-surface-container-low/60 p-3 sm:flex-row sm:items-center sm:justify-between">
      {hasOperational && (
        <div className="flex flex-wrap items-center gap-2">
          {actions.canPay && (
            <Button size="sm" variant="primary" icon={Banknote} onClick={onPay}>
              {ORDER_ACTION_MESSAGES.collect}
            </Button>
          )}
          {actions.canDeliver && (
            <Button size="sm" variant="soft" icon={PackageCheck} onClick={onDeliver}>
              {ORDER_ACTION_MESSAGES.deliver}
            </Button>
          )}
        </div>
      )}

      {hasAdmin && (
        <div
          className={`flex flex-wrap items-center gap-2 ${
            hasOperational ? 'border-t border-surface-variant/20 pt-2.5 sm:border-t-0 sm:pt-0' : ''
          }`}
        >
          {actions.canEdit && (
            <Button size="sm" variant="secondary" icon={Pencil} onClick={onEdit}>
              {ORDER_DETAIL_MESSAGES.edit}
            </Button>
          )}
          {actions.canCancel && (
            <Button size="sm" variant="dangerGhost" icon={Ban} onClick={onCancel}>
              {ORDER_DETAIL_MESSAGES.cancel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
