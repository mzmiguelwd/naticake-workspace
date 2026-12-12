import { useEffect, useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';

import { apiErrorMessage } from '../../lib/api-error';
import { Dialog } from './Dialog';
import { InlineAlert } from './InlineAlert';
import { UI_MESSAGES } from './ui.messages';

const M = UI_MESSAGES.file;

interface RemoteFileDialogProps {
  title: string;
  alt: string;
  /** Downloads the file with the session; called once per opening. */
  load: () => Promise<Blob>;
  onClose: () => void;
}

type FileState =
  | { status: 'loading' }
  | { status: 'ready'; url: string; pdf: boolean }
  | { status: 'error'; message: string };

/**
 * An image or PDF downloaded on demand into a temporary object URL, released on close, so
 * nothing stays in the browser. Images show here; a PDF opens in a new tab (phones handle it
 * better than an embed).
 */
export function RemoteFileDialog({ title, alt, load, onClose }: Readonly<RemoteFileDialogProps>) {
  const [file, setFile] = useState<FileState>({ status: 'loading' });

  useEffect(() => {
    let url: string | null = null;
    let isCurrent = true;
    const open = async () => {
      try {
        const blob = await load();
        url = URL.createObjectURL(blob);
        if (isCurrent) setFile({ status: 'ready', url, pdf: blob.type === 'application/pdf' });
      } catch (error) {
        if (isCurrent) setFile({ status: 'error', message: apiErrorMessage(error, M.failed) });
      }
    };
    void open();
    return () => {
      isCurrent = false;
      if (url) URL.revokeObjectURL(url);
    };
    // `load` is rebuilt by the parent on every render; the dialog loads once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Dialog title={title} size="4xl" onClose={onClose}>
      {file.status === 'loading' && (
        <output className="block py-16 text-center text-sm text-on-surface-variant">
          {M.loading}
        </output>
      )}
      {file.status === 'error' && <InlineAlert message={file.message} />}
      {file.status === 'ready' && !file.pdf && (
        <div className="flex items-center justify-center overflow-hidden rounded-xl bg-surface-container-low">
          <img src={file.url} alt={alt} className="max-h-[75vh] w-full object-contain" />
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
