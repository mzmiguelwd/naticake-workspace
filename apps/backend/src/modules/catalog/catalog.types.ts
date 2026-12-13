import type { z } from 'zod';

import type { ImageMimeType } from './catalog.constants.js';
import type {
  createCategorySchema,
  createProductSchema,
  updateCategorySchema,
  updateProductSchema,
} from './catalog.schemas.js';

/** Input types come from the schemas: the schema is the single source of truth. */
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

/** Bytes of an image that still has to be stored. */
export type UploadedImage = { mimeType: ImageMimeType; data: Buffer };

/** What the client asked for: a new image, an existing URL to keep, or none (null). */
export type ProductImageInput = ({ type: 'upload' } & UploadedImage) | { type: 'url'; url: string };

export type CategoryDto = {
  id: number;
  name: string;
  sortOrder: number;
};

/** Dates are `Date` here and ISO strings on the wire (JSON has no date type). */
export type ProductDto = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  prepTimeMinutes: number;
  isActive: boolean;
  /** false: sold only at the store; the WhatsApp bot and the Meta catalog skip it. */
  availableOnWhatsApp: boolean;
  categoryId: number;
  category: CategoryDto;
  createdAt: Date;
  updatedAt: Date;
};
