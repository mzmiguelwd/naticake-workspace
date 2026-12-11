import { z } from 'zod';

import {
  CATEGORY_NAME_MAX_LENGTH,
  DEFAULT_PREP_TIME_MINUTES,
  DEFAULT_SORT_ORDER,
  type ImageMimeType,
  INT32_MAX,
  MAX_IMAGE_BYTES,
  PREP_TIME_MAX_MINUTES,
  PREP_TIME_MIN_MINUTES,
  PRICE_MAX_DECIMALS,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_IMAGE_URL_MAX_LENGTH,
  PRODUCT_MAX_PRICE,
  PRODUCT_NAME_MAX_LENGTH,
  SORT_ORDER_MAX,
  SORT_ORDER_MIN,
  UPLOADS_PUBLIC_PREFIX,
} from './catalog.constants.js';
import type { ProductImageInput } from './catalog.types.js';

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  nameType: 'El nombre debe ser texto.',
  nameRequired: 'El nombre es obligatorio.',
  categoryNameTooLong: `El nombre no puede superar los ${CATEGORY_NAME_MAX_LENGTH} caracteres.`,
  productNameTooLong: `El nombre no puede superar los ${PRODUCT_NAME_MAX_LENGTH} caracteres.`,
  descriptionType: 'La descripción debe ser texto.',
  descriptionTooLong: `La descripción no puede superar los ${PRODUCT_DESCRIPTION_MAX_LENGTH} caracteres.`,
  priceInvalid: 'El precio debe ser un número mayor que 0.',
  priceDecimals: `El precio debe tener ${PRICE_MAX_DECIMALS} decimales como máximo.`,
  priceTooHigh: 'El precio es demasiado alto.',
  idInvalid: 'Debe ser un entero positivo.',
  uuidInvalid: 'Debe ser un UUID válido.',
  sortOrderInvalid: 'El orden debe ser un número entero.',
  prepTimeInvalid: `El tiempo de preparación debe ser un entero entre ${PREP_TIME_MIN_MINUTES} y ${PREP_TIME_MAX_MINUTES} minutos.`,
  isActiveType: 'El estado debe ser verdadero o falso.',
  availableOnWhatsAppType: 'La disponibilidad por WhatsApp debe ser verdadera o falsa.',
  imageType: 'La imagen debe ser una URL o una imagen en base64.',
  imageFormat: 'Solo se permiten imágenes JPG, PNG o WebP.',
  imageData: 'La imagen no contiene datos válidos.',
  imageSize: 'La imagen debe pesar máximo 2 MB.',
  emptyUpdate: 'Debe proporcionar al menos un campo para actualizar.',
} as const;

const IMAGE_ISSUES = {
  format: VALIDATION_MESSAGES.imageFormat,
  data: VALIDATION_MESSAGES.imageData,
  size: VALIDATION_MESSAGES.imageSize,
} as const;

type ImageIssue = keyof typeof IMAGE_ISSUES;

const DATA_URL_PATTERN = /^data:(image\/(?:jpeg|png|webp));base64,([a-z\d+/]*={0,2})$/i;

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** Decodes a data URL, checking format, real base64 content and size. */
function parseDataUrl(value: string): ProductImageInput | ImageIssue {
  const [, mime, base64] = DATA_URL_PATTERN.exec(value) ?? [];
  if (!mime || base64 === undefined) return 'format';

  const data = Buffer.from(base64, 'base64');
  const isRealBase64 =
    base64.length > 0 && data.toString('base64').replaceAll('=', '') === base64.replaceAll('=', '');
  if (!isRealBase64) return 'data';
  if (data.byteLength > MAX_IMAGE_BYTES) return 'size';

  return { type: 'upload', mimeType: mime.toLowerCase() as ImageMimeType, data };
}

function isLocalUploadUrl(value: string): boolean {
  return value.startsWith(`${UPLOADS_PUBLIC_PREFIX}/`) && !value.includes('..');
}

/** Blank means "no image"; a URL (external or one of our uploads) is kept as is. */
function parseImage(raw: string): ProductImageInput | null | ImageIssue {
  const value = raw.trim();
  if (value === '') return null;
  if (
    value.length <= PRODUCT_IMAGE_URL_MAX_LENGTH &&
    (isHttpUrl(value) || isLocalUploadUrl(value))
  ) {
    return { type: 'url', url: value };
  }

  return value.startsWith('data:') ? parseDataUrl(value) : 'format';
}

export const imageField = z
  .string(VALIDATION_MESSAGES.imageType)
  .nullable()
  .transform((raw, ctx) => {
    if (raw === null) return null;

    const parsed = parseImage(raw);
    if (typeof parsed !== 'string') return parsed;

    ctx.addIssue({ code: 'custom', message: IMAGE_ISSUES[parsed] });
    return z.NEVER;
  });

const hasAtMostPriceDecimals = (value: number): boolean =>
  Number(value.toFixed(PRICE_MAX_DECIMALS)) === value;

const hasAtLeastOneField = (value: object): boolean => Object.keys(value).length > 0;

const positiveInt = z.coerce
  .number(VALIDATION_MESSAGES.idInvalid)
  .int(VALIDATION_MESSAGES.idInvalid)
  .positive(VALIDATION_MESSAGES.idInvalid)
  .max(INT32_MAX, VALIDATION_MESSAGES.idInvalid);

const categoryName = z
  .string(VALIDATION_MESSAGES.nameType)
  .trim()
  .min(1, VALIDATION_MESSAGES.nameRequired)
  .max(CATEGORY_NAME_MAX_LENGTH, VALIDATION_MESSAGES.categoryNameTooLong);

const sortOrder = z.coerce
  .number(VALIDATION_MESSAGES.sortOrderInvalid)
  .int(VALIDATION_MESSAGES.sortOrderInvalid)
  .min(SORT_ORDER_MIN, VALIDATION_MESSAGES.sortOrderInvalid)
  .max(SORT_ORDER_MAX, VALIDATION_MESSAGES.sortOrderInvalid);

const productName = z
  .string(VALIDATION_MESSAGES.nameType)
  .trim()
  .min(1, VALIDATION_MESSAGES.nameRequired)
  .max(PRODUCT_NAME_MAX_LENGTH, VALIDATION_MESSAGES.productNameTooLong);

/** An empty description is stored as null. */
const description = z
  .string(VALIDATION_MESSAGES.descriptionType)
  .trim()
  .max(PRODUCT_DESCRIPTION_MAX_LENGTH, VALIDATION_MESSAGES.descriptionTooLong)
  .nullable()
  .transform((value) => value || null);

const price = z
  .union(
    [
      z.number(VALIDATION_MESSAGES.priceInvalid),
      z
        .string(VALIDATION_MESSAGES.priceInvalid)
        .trim()
        .min(1, VALIDATION_MESSAGES.priceInvalid)
        .transform(Number),
    ],
    VALIDATION_MESSAGES.priceInvalid,
  )
  .pipe(
    z
      .number(VALIDATION_MESSAGES.priceInvalid)
      .gt(0, VALIDATION_MESSAGES.priceInvalid)
      .max(PRODUCT_MAX_PRICE, VALIDATION_MESSAGES.priceTooHigh)
      .refine(hasAtMostPriceDecimals, VALIDATION_MESSAGES.priceDecimals),
  );

const prepTimeMinutes = z.coerce
  .number(VALIDATION_MESSAGES.prepTimeInvalid)
  .int(VALIDATION_MESSAGES.prepTimeInvalid)
  .min(PREP_TIME_MIN_MINUTES, VALIDATION_MESSAGES.prepTimeInvalid)
  .max(PREP_TIME_MAX_MINUTES, VALIDATION_MESSAGES.prepTimeInvalid);

const isActive = z.boolean(VALIDATION_MESSAGES.isActiveType);
const availableOnWhatsApp = z.boolean(VALIDATION_MESSAGES.availableOnWhatsAppType);

export const categoryIdParamSchema = z.object({ id: positiveInt });
export const productIdParamSchema = z.object({
  id: z.uuid(VALIDATION_MESSAGES.uuidInvalid),
});

export const createCategorySchema = z.strictObject({
  name: categoryName,
  sortOrder: sortOrder.default(DEFAULT_SORT_ORDER),
});

export const updateCategorySchema = z
  .strictObject({ name: categoryName.optional(), sortOrder: sortOrder.optional() })
  .refine(hasAtLeastOneField, { message: VALIDATION_MESSAGES.emptyUpdate, path: ['category'] });

/**
 * `image` (a new image) and `imageUrl` (the current one) are both accepted for compatibility
 * with the form, and are merged into a single `image`. `null` removes the image.
 */
export const createProductSchema = z
  .strictObject({
    name: productName,
    description: description.optional(),
    price,
    categoryId: positiveInt,
    prepTimeMinutes: prepTimeMinutes.default(DEFAULT_PREP_TIME_MINUTES),
    isActive: isActive.default(true),
    availableOnWhatsApp: availableOnWhatsApp.default(true),
    image: imageField.optional(),
    imageUrl: imageField.optional(),
  })
  .transform(({ image, imageUrl, ...product }) => ({
    ...product,
    image: image !== undefined ? image : (imageUrl ?? null),
  }));

/** `image` stays undefined when the request does not touch the image. */
export const updateProductSchema = z
  .strictObject({
    name: productName.optional(),
    description: description.optional(),
    price: price.optional(),
    categoryId: positiveInt.optional(),
    prepTimeMinutes: prepTimeMinutes.optional(),
    isActive: isActive.optional(),
    availableOnWhatsApp: availableOnWhatsApp.optional(),
    image: imageField.optional(),
    imageUrl: imageField.optional(),
  })
  .refine(hasAtLeastOneField, { message: VALIDATION_MESSAGES.emptyUpdate, path: ['product'] })
  .transform(({ image, imageUrl, ...changes }) => ({
    ...changes,
    image: image !== undefined ? image : imageUrl,
  }));
