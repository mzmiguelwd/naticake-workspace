import type { ChangeEvent } from 'react';

import {
  CATALOG_MESSAGES,
  FIELD_INPUT_CLASS,
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_TYPES,
} from '../catalog.constants';
import { CatalogField } from './CatalogField';

type ProductImageFieldProps = {
  imageData: string;
  imageUrl: string;
  onSelect: (dataUrl: string) => void;
  onError: (message: string) => void;
};

const ACCEPTED_TYPES = PRODUCT_IMAGE_TYPES.join(',');

export function ProductImageField({
  imageData,
  imageUrl,
  onSelect,
  onError,
}: Readonly<ProductImageFieldProps>) {
  const preview = imageData || imageUrl;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
      onError(CATALOG_MESSAGES.imageTooLarge);
      return;
    }

    if (!(PRODUCT_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      onError(CATALOG_MESSAGES.imageTypeInvalid);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => onSelect(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <CatalogField label="Imagen">
        <input
          type="file"
          accept={ACCEPTED_TYPES}
          onChange={handleChange}
          className={`${FIELD_INPUT_CLASS} border-dashed`}
        />
      </CatalogField>
      {preview && (
        <img
          src={preview}
          alt={imageData ? 'Vista previa' : 'Imagen actual'}
          className="mt-3 h-24 w-full rounded-xl object-cover"
        />
      )}
    </div>
  );
}
