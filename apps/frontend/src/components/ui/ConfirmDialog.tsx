import type { ReactNode } from 'react';

import { Button } from './Button';
import { Dialog } from './Dialog';
import { InlineAlert } from './InlineAlert';
import { UI_MESSAGES } from './ui.messages';

interface ConfirmDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  isConfirming?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = UI_MESSAGES.confirm,
  cancelLabel = UI_MESSAGES.cancel,
  variant = 'primary',
  isConfirming = false,
  error,
  onConfirm,
  onClose,
}: Readonly<ConfirmDialogProps>) {
  const handleClose = () => {
    if (!isConfirming) onClose();
  };

  return (
    <Dialog title={title} size="md" onClose={handleClose}>
      <div className="flex flex-col gap-5">
        <div className="text-sm leading-relaxed text-on-surface-variant">{description}</div>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={handleClose} disabled={isConfirming}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant}
            onClick={onConfirm}
            isLoading={isConfirming}
            loadingText={UI_MESSAGES.processing}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
