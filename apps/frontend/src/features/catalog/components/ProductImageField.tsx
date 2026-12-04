import type { ChangeEvent } from 'react';

import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import {
  CATALOG_MESSAGES,
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_TYPES,
} from '../catalog.constants';

type ProductImageFieldProps = {
  imageData: string;
  imageUrl: string;
  disabled?: boolean;
  onSelect: (dataUrl: string) => void;
  onError: (message: string) => void;
};

const ACCEPTED_TYPES = PRODUCT_IMAGE_TYPES.join(',');
const MAX_SIZE_MB = Math.round(PRODUCT_IMAGE_MAX_BYTES / (1024 * 1024));

export function ProductImageField({
  imageData,
  imageUrl,
  disabled = false,
  onSelect,
  onError,
}: Readonly<ProductImageFieldProps>) {
  const preview = imageData || imageUrl;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
      event.target.value = '';
      onError(CATALOG_MESSAGES.imageTooLarge);
      return;
    }

    if (!(PRODUCT_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      event.target.value = '';
      onError(CATALOG_MESSAGES.imageTypeInvalid);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => onSelect(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => {
      event.target.value = '';
      onError('No pudimos leer la imagen seleccionada.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <FormField
        id="product-image"
        label="Imagen (opcional)"
        hint={`Formatos permitidos: JPG, PNG o WebP. Máximo ${MAX_SIZE_MB} MB.`}
      >
        {(aria) => (
          <input
            id="product-image"
            type="file"
            accept={ACCEPTED_TYPES}
            disabled={disabled}
            {...aria}
            onChange={handleChange}
            className={`${FORM_CONTROL_CLASS} border-dashed text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary hover:file:bg-primary/15`}
          />
        )}
      </FormField>
      {preview && (
        <img
          src={preview}
          alt={imageData ? 'Vista previa' : 'Imagen actual'}
          className="mt-3 h-28 w-full rounded-xl border border-surface-variant/25 object-cover"
        />
      )}
    </div>
  );
}
