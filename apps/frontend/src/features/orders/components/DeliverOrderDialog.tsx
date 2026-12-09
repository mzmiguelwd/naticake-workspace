import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ORDER_ACTION_MESSAGES as M } from '../orders.constants';

interface DeliverOrderDialogProps {
  orderLabel: string;
  customerLabel: string;
  isConfirming: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** "Did this order reach the customer?" before marking it delivered. */
export function DeliverOrderDialog({
  orderLabel,
  customerLabel,
  isConfirming,
  error,
  onConfirm,
  onClose,
}: Readonly<DeliverOrderDialogProps>) {
  return (
    <ConfirmDialog
      title={M.deliverTitle}
      description={
        <>
          {M.deliverQuestion.before}{' '}
          <strong className="font-bold text-on-surface">{orderLabel}</strong> {M.deliverQuestion.of}{' '}
          <strong className="font-bold text-on-surface">{customerLabel}</strong>{' '}
          {M.deliverQuestion.after}
        </>
      }
      confirmLabel={M.deliverConfirm}
      variant="primary"
      isConfirming={isConfirming}
      error={error}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
