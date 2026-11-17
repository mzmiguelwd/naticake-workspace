export const CATEGORY_NAME_MAX_LENGTH = 60;
export const PRODUCT_NAME_MAX_LENGTH = 120;

export const PRODUCT_MIN_PRICE = 0.01;
export const PRODUCT_PRICE_PATTERN = /^\d+(?:\.\d{1,2})?$/;

export const PREP_TIME_MIN_MINUTES = 1;
export const PREP_TIME_MAX_MINUTES = 480;
export const DEFAULT_PREP_TIME_MINUTES = '40';

const BYTES_PER_MB = 1024 * 1024;
/** Mirror of the backend image limit; keep both in sync. */
export const PRODUCT_IMAGE_MAX_MB = 2;
export const PRODUCT_IMAGE_MAX_BYTES = PRODUCT_IMAGE_MAX_MB * BYTES_PER_MB;
export const PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const FIELD_LABEL_CLASS =
  'mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant';
export const FIELD_INPUT_CLASS =
  'w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm outline-none focus:border-primary';

/** Messages shown to the end user (Spanish). */
export const CATALOG_MESSAGES = {
  loadFailed: 'No se pudo cargar el catálogo',
  categorySaveFailed: 'No se pudo guardar la categoría',
  categoryDeleteFailed: 'No se pudo eliminar la categoría',
  productSaveFailed: 'No se pudo guardar el producto',
  productDeleteFailed: 'No se pudo eliminar el producto',
  productToggleFailed: 'No se pudo cambiar el estado del producto',
  categoryNameInvalid: `El nombre debe tener entre 1 y ${CATEGORY_NAME_MAX_LENGTH} caracteres.`,
  productNameInvalid: `El nombre debe tener entre 1 y ${PRODUCT_NAME_MAX_LENGTH} caracteres.`,
  priceInvalid: `El precio debe ser mayor que ${PRODUCT_MIN_PRICE} y tener máximo 2 decimales.`,
  prepTimeInvalid: `El tiempo de preparación debe estar entre ${PREP_TIME_MIN_MINUTES} y ${PREP_TIME_MAX_MINUTES} minutos.`,
  categoryRequired: 'Debes seleccionar una categoría.',
  imageTooLarge: `La imagen debe ser menor o igual a ${PRODUCT_IMAGE_MAX_MB} MB.`,
  imageTypeInvalid: 'Solo se aceptan imágenes JPG, PNG o WebP.',
  confirmDeleteCategory: '¿Seguro que quieres eliminar esta categoría?',
  confirmDeleteProduct: '¿Seguro que quieres eliminar este producto?',
} as const;
