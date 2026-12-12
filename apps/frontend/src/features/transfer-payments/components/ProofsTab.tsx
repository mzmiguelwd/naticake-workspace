import { useState } from 'react';
import { Receipt } from 'lucide-react';

import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../components/ui/states/ListSkeleton';
import { formatOrderNumber } from '../../orders/orders.utils';
import { PROOFS_MESSAGES as M } from '../transfer-payments.constants';
import type { PendingProof } from '../transfer-payments.types';
import { ConfirmProofDialog } from './ConfirmProofDialog';
import { ProofCard } from './ProofCard';
import { ProofFileDialog } from './ProofFileDialog';
import { RejectProofDialog } from './RejectProofDialog';

interface ProofsTabProps {
  proofs: PendingProof[] | null;
  error: string | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

type OpenDialog = { kind: 'view' | 'confirm' | 'reject'; proof: PendingProof } | null;

/** Caja → Por verificar: transfer proofs sent by WhatsApp customers, oldest first. */
export function ProofsTab({ proofs, error, isLoading, refresh }: Readonly<ProofsTabProps>) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const close = () => setDialog(null);
  const done = () => {
    setDialog(null);
    void refresh();
  };

  if (isLoading && !proofs) return <ListSkeleton variant="card" rows={3} label={M.tab} />;
  if (error && !proofs) return <ErrorState message={error} onRetry={() => void refresh()} />;

  const list = proofs ?? [];
  const orderLabel = dialog ? formatOrderNumber(dialog.proof.order) : '';

  return (
    <div className="flex flex-col gap-3 px-4 pb-6">
      {list.length === 0 ? (
        <EmptyState icon={Receipt} title={M.emptyTitle} description={M.emptyDescription} />
      ) : (
        <>
          <p className="text-xs leading-relaxed text-on-surface-variant">{M.intro}</p>
          {list.map((proof) => (
            <ProofCard
              key={proof.id}
              proof={proof}
              onView={(item) => setDialog({ kind: 'view', proof: item })}
              onConfirm={(item) => setDialog({ kind: 'confirm', proof: item })}
              onReject={(item) => setDialog({ kind: 'reject', proof: item })}
            />
          ))}
        </>
      )}

      {dialog?.kind === 'view' && (
        <ProofFileDialog paymentId={dialog.proof.id} orderLabel={orderLabel} onClose={close} />
      )}
      {dialog?.kind === 'confirm' && (
        <ConfirmProofDialog
          proof={dialog.proof}
          orderLabel={orderLabel}
          onClose={close}
          onDone={done}
        />
      )}
      {dialog?.kind === 'reject' && (
        <RejectProofDialog
          proof={dialog.proof}
          orderLabel={orderLabel}
          onClose={close}
          onDone={done}
        />
      )}
    </div>
  );
}
