import { AppError, httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';

/** Stable identifiers the frontend can rely on. */
export const CATALOG_ERROR_CODES = {
  categoryNameTaken: 'CATEGORY_NAME_TAKEN',
  categoryNotFound: 'CATEGORY_NOT_FOUND',
  categoryHasProducts: 'CATEGORY_HAS_PRODUCTS',
  productNotFound: 'PRODUCT_NOT_FOUND',
  productHasOrderItems: 'PRODUCT_HAS_ORDER_ITEMS',
  imageUploadFailed: 'IMAGE_UPLOAD_FAILED',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  categoryNameTaken: 'Ya existe una categoría con ese nombre',
  categoryNotFound: 'Categoría no encontrada',
  categoryHasProducts: 'La categoría tiene productos asociados y no puede eliminarse',
  productNotFound: 'Producto no encontrado',
  productHasOrderItems: 'El producto tiene pedidos asociados; desactívalo en lugar de eliminarlo',
  imageUploadFailed: 'No se pudo guardar la imagen del producto',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const catalogErrors = {
  categoryNameTaken: () =>
    httpErrors.conflict(CATALOG_ERROR_CODES.categoryNameTaken, ERROR_MESSAGES.categoryNameTaken),

  categoryNotFound: () =>
    httpErrors.notFound(CATALOG_ERROR_CODES.categoryNotFound, ERROR_MESSAGES.categoryNotFound),

  categoryHasProducts: () =>
    httpErrors.conflict(
      CATALOG_ERROR_CODES.categoryHasProducts,
      ERROR_MESSAGES.categoryHasProducts,
    ),

  productNotFound: () =>
    httpErrors.notFound(CATALOG_ERROR_CODES.productNotFound, ERROR_MESSAGES.productNotFound),

  productHasOrderItems: () =>
    httpErrors.conflict(
      CATALOG_ERROR_CODES.productHasOrderItems,
      ERROR_MESSAGES.productHasOrderItems,
    ),

  /** 5xx: the handler hides the code from the client and logs the cause. */
  imageUploadFailed: (cause?: unknown) =>
    new AppError(
      CATALOG_ERROR_CODES.imageUploadFailed,
      HTTP_STATUS.badGateway,
      ERROR_MESSAGES.imageUploadFailed,
      undefined,
      { cause },
    ),
};
