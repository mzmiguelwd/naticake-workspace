import { Banknote, PackageCheck } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { ORDER_ACTION_MESSAGES as M } from '../orders.constants';
import type { OrderListItem } from '../orders.types';
import type { OrderDetailActions } from '../orders.utils';

interface OrderCardActionsProps {
  order: OrderListItem;
  actions: Pick<OrderDetailActions, 'canPay' | 'canDeliver'>;
  onPay: (order: OrderListItem) => void;
  onDeliver: (order: OrderListItem) => void;
}

/** Deliver and collect buttons in an order card's footer. */
export function OrderCardActions({
  order,
  actions,
  onPay,
  onDeliver,
}: Readonly<OrderCardActionsProps>) {
  return (
    <>
      {actions.canDeliver && (
        <Button size="sm" variant="soft" icon={PackageCheck} onClick={() => onDeliver(order)}>
          {M.deliver}
        </Button>
      )}
      {actions.canPay && (
        <Button size="sm" variant="primary" icon={Banknote} onClick={() => onPay(order)}>
          {M.collect}
        </Button>
      )}
    </>
  );
}
