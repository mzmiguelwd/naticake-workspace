import { ImagePlus, Trash2 } from 'lucide-react';
import { type ChangeEvent, useRef } from 'react';

import { EVENT_IMAGE, EVENTS_MESSAGES } from '../events.constants';
import { imageFileError } from '../events.utils';

const M = EVENTS_MESSAGES.form.image;

interface EventImageFieldProps {
  previewUrl: string | null;
  disabled: boolean;
  onSelectDataUrl: (dataUrl: string) => void;
  onRemove: () => void;
  onError: (message: string) => void;
}

/** Optional stand photo: pick (JPG, PNG or WebP up to 2 MB), change or remove. */
export function EventImageField({
  previewUrl,
  disabled,
  onSelectDataUrl,
  onRemove,
  onError,
}: Readonly<EventImageFieldProps>) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const error = imageFileError(file);
    if (error) {
      onError(error);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onSelectDataUrl(reader.result);
    };
    reader.onerror = () => onError(M.readFailed);
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        {M.label}
      </span>

      <input
        ref={inputRef}
        type="file"
        accept={EVENT_IMAGE.types.join(',')}
        disabled={disabled}
        onChange={handleFileChange}
        className="hidden"
      />

      {previewUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-surface-variant/30 bg-surface-variant/10">
          <img src={previewUrl} alt={M.previewAlt} className="h-44 w-full object-cover" />
          <div className="absolute right-2 top-2 flex gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-surface/90 px-2.5 py-1.5 text-xs font-bold text-on-surface shadow-sm backdrop-blur-sm hover:bg-surface"
            >
              {M.change}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onRemove}
              aria-label={M.remove}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface/90 text-error shadow-sm backdrop-blur-sm hover:bg-surface"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-surface-variant/50 bg-surface-container-lowest px-4 py-4 text-xs text-on-surface-variant transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
        >
          <ImagePlus className="h-5 w-5" aria-hidden="true" />
          <span className="font-semibold">{M.upload}</span>
          <span className="text-[11px] opacity-75">{M.uploadHint}</span>
        </button>
      )}
    </div>
  );
}
