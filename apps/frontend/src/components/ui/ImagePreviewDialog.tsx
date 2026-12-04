import { Dialog } from './Dialog';

interface ImagePreviewDialogProps {
  src: string;
  alt: string;
  title?: string;
  onClose: () => void;
}

export function ImagePreviewDialog({
  src,
  alt,
  title = 'Vista completa',
  onClose,
}: Readonly<ImagePreviewDialogProps>) {
  return (
    <Dialog title={title} size="4xl" onClose={onClose}>
      <div className="flex items-center justify-center overflow-hidden rounded-xl bg-surface-container-low">
        <img src={src} alt={alt} className="max-h-[75vh] w-full object-contain" />
      </div>
    </Dialog>
  );
}
