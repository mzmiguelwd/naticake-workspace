import { useEffect, useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';

import { Dialog } from '../../../components/ui/Dialog';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { apiErrorMessage } from '../../../lib/api-error';
import { transferPaymentsApi } from '../transfer-payments.api';
import { PROOFS_MESSAGES as M } from '../transfer-payments.constants';
import { isPdf } from '../transfer-payments.utils';

interface ProofFileDialogProps {
  paymentId: string;
  orderLabel: string;
  onClose: () => void;
}

type FileState =
  | { status: 'loading' }
  | { status: 'ready'; url: string; pdf: boolean }
  | { status: 'error'; message: string };

/**
 * The proof, downloaded with the session into a temporary object URL (released on close).
 * Images show here; a PDF opens in a new tab, which phones handle better than an embed.
 */
export function ProofFileDialog({
  paymentId,
  orderLabel,
  onClose,
}: Readonly<ProofFileDialogProps>) {
  const [file, setFile] = useState<FileState>({ status: 'loading' });

  useEffect(() => {
    let url: string | null = null;
    let isCurrent = true;
    const load = async () => {
      try {
        const blob = await transferPaymentsApi.proofFile(paymentId);
        url = URL.createObjectURL(blob);
        if (isCurrent) setFile({ status: 'ready', url, pdf: isPdf(blob) });
      } catch (error) {
        if (isCurrent) setFile({ status: 'error', message: apiErrorMessage(error, M.fileFailed) });
      }
    };
    void load();
    return () => {
      isCurrent = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [paymentId]);

  return (
    <Dialog title={M.fileTitle(orderLabel)} size="4xl" onClose={onClose}>
      {file.status === 'loading' && (
        <output className="block py-16 text-center text-sm text-on-surface-variant">
          {M.fileLoading}
        </output>
      )}
      {file.status === 'error' && <InlineAlert message={file.message} />}
      {file.status === 'ready' && !file.pdf && (
        <div className="flex items-center justify-center overflow-hidden rounded-xl bg-surface-container-low">
          <img
            src={file.url}
            alt={M.fileAlt(orderLabel)}
            className="max-h-[75vh] w-full object-contain"
          />
        </div>
      )}
      {file.status === 'ready' && file.pdf && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <FileText className="h-10 w-10 text-on-surface-variant" aria-hidden="true" />
          <p className="text-sm text-on-surface-variant">{M.pdfHint}</p>
          <a
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary shadow-sm hover:opacity-90"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {M.openPdf}
          </a>
        </div>
      )}
    </Dialog>
  );
}
