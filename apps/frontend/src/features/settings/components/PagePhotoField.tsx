import { ImagePlus, Trash2 } from 'lucide-react';
import { type ChangeEvent, useRef } from 'react';

import { PAGE_PHOTO, SETTINGS_MESSAGES } from '../settings.constants';
import { pagePhotoError } from '../settings.utils';

const M = SETTINGS_MESSAGES.page;

interface PagePhotoFieldProps {
  /** The slot's name, as the Admin reads it (Grande, Izquierda, Derecha). */
  label: string;
  previewUrl: string | null;
  disabled: boolean;
  onSelectDataUrl: (dataUrl: string) => void;
  onRemove: () => void;
  onError: (message: string) => void;
}

/**
 * One hero photo, round like on the public page. Empty, the page uses a catalog photo; the
 * Admin can pick a new one (JPG, PNG or WebP up to 2 MB), change it or remove it.
 */
export function PagePhotoField({
  label,
  previewUrl,
  disabled,
  onSelectDataUrl,
  onRemove,
  onError,
}: Readonly<PagePhotoFieldProps>) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const error = pagePhotoError(file);
    if (error) {
      onError(error);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onSelectDataUrl(reader.result);
    };
    reader.onerror = () => onError(M.photoReadFailed);
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept={PAGE_PHOTO.types.join(',')}
        disabled={disabled}
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          aria-label={previewUrl ? M.change(label) : M.upload(label)}
          className="flex aspect-square w-20 items-center justify-center overflow-hidden rounded-full border border-dashed border-surface-variant/50 bg-surface-container-lowest text-on-surface-variant transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 sm:w-24"
        >
          {previewUrl ? (
            <img src={previewUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 px-2 text-[11px] font-semibold leading-tight">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
              {M.catalogPhoto}
            </span>
          )}
        </button>

        {previewUrl && (
          <button
            type="button"
            disabled={disabled}
            onClick={onRemove}
            aria-label={M.removePhoto(label)}
            className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-surface text-error shadow-sm ring-1 ring-surface-variant/40 hover:bg-surface-container-low"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <span className="text-xs font-semibold text-on-surface-variant">{label}</span>
    </div>
  );
}
