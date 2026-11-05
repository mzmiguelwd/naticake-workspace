import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

import { AppError, httpErrors } from '../../shared/errors/app-error.js';
import { catalogRepository } from './catalog.repository.js';
import { getLocalImageDirectory } from './catalog.storage.js';

export { catalogRepository } from './catalog.repository.js';

export type CategoryRecord = {
  id: number;
  name: string;
  sortOrder: number;
};

export type ProductRecord = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  prepTimeMinutes: number;
  isActive: boolean;
  categoryId: number;
  createdAt: Date;
  updatedAt: Date;
};

export interface CatalogRepository {
  listCategories(): Promise<CategoryRecord[]>;
  findCategoryById(id: number): Promise<CategoryRecord | null>;
  findCategoryByName(name: string): Promise<CategoryRecord | null>;
  createCategory(input: { name: string; sortOrder: number }): Promise<CategoryRecord>;
  updateCategory(id: number, input: { name?: string; sortOrder?: number }): Promise<CategoryRecord>;
  deleteCategory(id: number): Promise<void>;
  countProductsInCategory(categoryId: number): Promise<number>;
  listProducts(): Promise<ProductRecord[]>;
  findProductById(id: string): Promise<ProductRecord | null>;
  createProduct(input: {
    name: string;
    description?: string | null;
    price: number;
    imageUrl?: string | null;
    categoryId: number;
    prepTimeMinutes: number;
    isActive?: boolean;
  }): Promise<ProductRecord>;
  updateProduct(
    id: string,
    input: Partial<{
      name: string;
      description: string | null;
      price: number;
      imageUrl: string | null;
      categoryId: number;
      prepTimeMinutes: number;
      isActive: boolean;
    }>,
  ): Promise<ProductRecord>;
  deleteProduct(id: string): Promise<void>;
  countOrderItemsForProduct(productId: string): Promise<number>;
  listActiveMenu(): Promise<
    Array<
      ProductRecord & {
        category: { id: number; name: string; sortOrder: number };
      }
    >
  >;
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const categoryFields = {
  name: z.string().trim().min(1).max(60),
  sortOrder: z.coerce.number().int(),
};
const productFields = {
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  price: z
    .union([z.number(), z.string()])
    .transform((value) => coerceCurrency(value))
    .pipe(
      z
        .number()
        .finite()
        .gt(0)
        .refine((value) => Number(value.toFixed(2)) === value, {
          message: 'El precio debe tener 2 decimales como máximo',
        }),
    ),
  categoryId: z.coerce.number().int().positive(),
  prepTimeMinutes: z.coerce.number().int().min(1).max(480).default(40),
  isActive: z.boolean().default(true),
  imageUrl: z.string().url().nullable().optional(),
  image: z.string().nullable().optional(),
};

const categoryCreateSchema = z
  .object({
    ...categoryFields,
  })
  .strict();
const categoryUpdateSchema = z
  .object({
    name: categoryFields.name.optional(),
    sortOrder: categoryFields.sortOrder.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0);
const productCreateSchema = z.object(productFields).strict();
const productUpdateSchema = z
  .object({
    name: productFields.name.optional(),
    description: productFields.description,
    price: productFields.price.optional(),
    categoryId: productFields.categoryId.optional(),
    prepTimeMinutes: z.coerce.number().int().min(1).max(480).optional(),
    isActive: z.boolean().optional(),
    imageUrl: productFields.imageUrl,
    image: productFields.image,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0);

function coerceCurrency(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      throw httpErrors.unprocessable('INVALID_PRICE', 'El precio debe ser un número válido');
    }
    return parsed;
  }
  throw httpErrors.unprocessable('INVALID_PRICE', 'El precio debe ser un número válido');
}

export function validateCategoryInput(input: unknown): { name: string; sortOrder: number } {
  const result = categoryCreateSchema
    .extend({ sortOrder: categoryFields.sortOrder.default(0) })
    .safeParse(input);
  if (!result.success) {
    throw httpErrors.unprocessable(
      'VALIDATION_ERROR',
      'Los datos de la categoría no son válidos',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'category',
        message: issue.message,
      })),
    );
  }

  return { name: result.data.name.trim(), sortOrder: result.data.sortOrder };
}

function validateCategoryUpdateInput(input: unknown): { name?: string; sortOrder?: number } {
  const result = categoryUpdateSchema.safeParse(input);
  if (!result.success) {
    throw httpErrors.unprocessable(
      'VALIDATION_ERROR',
      'Los datos de la categoría no son válidos',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'category',
        message: issue.message,
      })),
    );
  }
  return result.data;
}

export function validateProductInput(input: unknown): {
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  categoryId: number;
  prepTimeMinutes: number;
  isActive: boolean;
} {
  const result = productCreateSchema.safeParse(input);
  if (!result.success) {
    throw httpErrors.unprocessable(
      'VALIDATION_ERROR',
      'Los datos del producto no son válidos',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'product',
        message: issue.message,
      })),
    );
  }

  const { image, imageUrl, ...rest } = result.data;
  const normalizedImage = image !== undefined ? image : (imageUrl ?? null);

  return {
    ...rest,
    description: rest.description?.trim() || null,
    imageUrl: normalizedImage ? normalizedImage : null,
  };
}

type ProductUpdateInput = {
  name?: string;
  description?: string | null;
  price?: number;
  categoryId?: number;
  prepTimeMinutes?: number;
  isActive?: boolean;
  imageUrl?: string | null;
  image?: string | null;
};

function validateProductUpdateInput(input: unknown): ProductUpdateInput {
  const result = productUpdateSchema.safeParse(input);
  if (!result.success) {
    throw httpErrors.unprocessable(
      'VALIDATION_ERROR',
      'Los datos del producto no son válidos',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'product',
        message: issue.message,
      })),
    );
  }
  return result.data;
}

function normalizeImageInput(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === '') return null;

  if (typeof raw !== 'string') {
    throw httpErrors.unprocessable(
      'INVALID_IMAGE',
      'La imagen debe ser una url o un data URL válido',
      {
        field: 'image',
      },
    );
  }

  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const url = new URL(trimmed);
      if (url.protocol === 'http:' || url.protocol === 'https:') return trimmed;
    } catch {
      throw httpErrors.unprocessable(
        'INVALID_IMAGE',
        'La imagen debe ser una url o un data URL válido',
        { field: 'image' },
      );
    }
    throw httpErrors.unprocessable(
      'INVALID_IMAGE',
      'La imagen debe ser una url o un data URL válido',
      { field: 'image' },
    );
  }
  if (!trimmed.startsWith('data:')) {
    throw httpErrors.unprocessable('INVALID_IMAGE', 'Solo se permiten imágenes JPG, PNG o WebP', {
      field: 'image',
    });
  }

  const match = trimmed.match(/^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/]*={0,2})$/i);
  if (!match) {
    throw httpErrors.unprocessable('INVALID_IMAGE', 'Solo se permiten imágenes JPG, PNG o WebP', {
      field: 'image',
    });
  }

  const mime = match[1]?.toLowerCase();
  if (!mime || !ALLOWED_IMAGE_TYPES.has(mime)) {
    throw httpErrors.unprocessable('INVALID_IMAGE', 'Solo se permiten imágenes JPG, PNG o WebP', {
      field: 'image',
    });
  }

  const base64 = match[3] ?? '';
  const buffer = Buffer.from(base64, 'base64');
  if (
    base64.length === 0 ||
    buffer.toString('base64').replace(/=+$/, '') !== base64.replace(/=+$/, '')
  ) {
    throw httpErrors.unprocessable('INVALID_IMAGE', 'La imagen no contiene datos válidos', {
      field: 'image',
    });
  }
  const sizeBytes = buffer.byteLength;
  if (sizeBytes > MAX_IMAGE_BYTES) {
    throw httpErrors.unprocessable('INVALID_IMAGE', 'La imagen debe pesar máximo 2 MB', {
      field: 'image',
    });
  }

  return trimmed;
}

async function uploadProductImage(rawImage: unknown): Promise<string | null> {
  const image = normalizeImageInput(rawImage);
  if (!image) return null;

  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }

  const match = image.match(/^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/]*={0,2})$/i);
  if (!match) {
    throw httpErrors.unprocessable('INVALID_IMAGE', 'Solo se permiten imágenes JPG, PNG o WebP', {
      field: 'image',
    });
  }

  const mime = match[1]?.toLowerCase();
  const encodedData = match[3] ?? '';
  if (!mime) {
    throw httpErrors.unprocessable('INVALID_IMAGE', 'Solo se permiten imágenes JPG, PNG o WebP', {
      field: 'image',
    });
  }

  const extension = mime.includes('jpeg') ? 'jpg' : (mime.split('/')[1] ?? 'jpg');
  const buffer = Buffer.from(encodedData, 'base64');
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? 'menu-images';

  const driver = process.env.IMAGE_STORAGE_DRIVER ?? 'local';
  const objectName = `${randomUUID()}.${extension}`;

  if (driver === 'local') {
    const directory = getLocalImageDirectory();
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, objectName), buffer, { flag: 'wx' });
    return `/api/uploads/${objectName}`;
  }

  if (driver !== 'supabase') {
    throw new AppError(
      'IMAGE_STORAGE_CONFIG_INVALID',
      500,
      'El almacenamiento de imágenes no es válido',
    );
  }
  if (!supabaseUrl || !supabaseKey) {
    throw new AppError(
      'IMAGE_STORAGE_CONFIG_INVALID',
      500,
      'Falta configurar Supabase Storage para las imágenes',
    );
  }
  const objectPath = `products/${objectName}`;
  const storagePath = [bucket, ...objectPath.split('/')].map(encodeURIComponent).join('/');
  const storageUrl = supabaseUrl.replace(/\/+$/, '');
  const response = await fetch(`${storageUrl}/storage/v1/object/${storagePath}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': mime,
      'x-upsert': 'true',
    },
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    throw new AppError('IMAGE_UPLOAD_FAILED', 502, 'No se pudo guardar la imagen del producto');
  }

  return `${storageUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath}`;
}

export interface CatalogService {
  listCategories(): Promise<CategoryRecord[]>;
  createCategory(input: unknown): Promise<CategoryRecord>;
  updateCategory(id: number, input: unknown): Promise<CategoryRecord>;
  deleteCategory(id: number): Promise<void>;
  listProducts(): Promise<ProductRecord[]>;
  createProduct(input: unknown): Promise<ProductRecord>;
  updateProduct(id: string, input: unknown): Promise<ProductRecord>;
  deleteProduct(id: string): Promise<void>;
  getMenu(): Promise<
    Array<ProductRecord & { category: { id: number; name: string; sortOrder: number } }>
  >;
}

export function createCatalogService(
  repository: CatalogRepository = catalogRepository,
): CatalogService {
  return {
    async listCategories() {
      return repository.listCategories();
    },
    async createCategory(input) {
      const payload = validateCategoryInput(input);
      const existing = await repository.findCategoryByName(payload.name);
      if (existing) {
        throw httpErrors.conflict('CATEGORY_NAME_TAKEN', 'Ya existe una categoría con ese nombre');
      }
      return repository.createCategory(payload);
    },
    async updateCategory(id, input) {
      const category = await repository.findCategoryById(id);
      if (!category) {
        throw httpErrors.notFound('NOT_FOUND', 'Categoría no encontrada');
      }
      const changes = validateCategoryUpdateInput(input);
      const name = changes.name ?? category.name;
      if (name !== category.name) {
        const byName = await repository.findCategoryByName(name);
        if (byName && byName.id !== id) {
          throw httpErrors.conflict(
            'CATEGORY_NAME_TAKEN',
            'Ya existe una categoría con ese nombre',
          );
        }
      }
      return repository.updateCategory(id, changes);
    },
    async deleteCategory(id) {
      const category = await repository.findCategoryById(id);
      if (!category) {
        throw httpErrors.notFound('NOT_FOUND', 'Categoría no encontrada');
      }
      const products = await repository.countProductsInCategory(id);
      if (products > 0) {
        throw httpErrors.conflict(
          'CATEGORY_HAS_PRODUCTS',
          'La categoría tiene productos asociados y no puede eliminarse',
        );
      }
      await repository.deleteCategory(id);
    },
    async listProducts() {
      return repository.listProducts();
    },
    async createProduct(input) {
      const payload = validateProductInput(input);
      const category = await repository.findCategoryById(payload.categoryId);
      if (!category) {
        throw httpErrors.notFound('NOT_FOUND', 'Categoría no encontrada');
      }

      const inputRecord = input as Record<string, unknown>;
      const imageInput = inputRecord.image !== undefined ? inputRecord.image : payload.imageUrl;
      const imageUrl = await uploadProductImage(imageInput);
      return repository.createProduct({
        name: payload.name,
        description: payload.description,
        price: payload.price,
        imageUrl,
        categoryId: payload.categoryId,
        prepTimeMinutes: payload.prepTimeMinutes,
        isActive: payload.isActive,
      });
    },
    async updateProduct(id, input) {
      const product = await repository.findProductById(id);
      if (!product) {
        throw httpErrors.notFound('NOT_FOUND', 'Producto no encontrado');
      }
      const changes = validateProductUpdateInput(input);
      if (changes.categoryId !== undefined && changes.categoryId !== product.categoryId) {
        const category = await repository.findCategoryById(changes.categoryId);
        if (!category) {
          throw httpErrors.notFound('NOT_FOUND', 'Categoría no encontrada');
        }
      }

      const { image, imageUrl: inputImageUrl, ...productChanges } = changes;
      const hasImageChange = Object.hasOwn(changes, 'image') || Object.hasOwn(changes, 'imageUrl');
      if (!hasImageChange && Object.keys(productChanges).length === 0) {
        throw httpErrors.unprocessable(
          'VALIDATION_ERROR',
          'Los datos del producto no son válidos',
          [{ field: 'product', message: 'Debe proporcionar al menos un campo para actualizar' }],
        );
      }

      const nextImage = hasImageChange
        ? await uploadProductImage(image !== undefined ? image : inputImageUrl)
        : undefined;
      return repository.updateProduct(id, {
        ...productChanges,
        ...(hasImageChange ? { imageUrl: nextImage } : {}),
      });
    },
    async deleteProduct(id) {
      const product = await repository.findProductById(id);
      if (!product) {
        throw httpErrors.notFound('NOT_FOUND', 'Producto no encontrado');
      }
      const orderItems = await repository.countOrderItemsForProduct(id);
      if (orderItems > 0) {
        throw httpErrors.conflict(
          'PRODUCT_HAS_ORDER_ITEMS',
          'El producto tiene pedidos asociados; desactívalo en lugar de eliminarlo',
        );
      }
      await repository.deleteProduct(id);
    },
    async getMenu() {
      return repository.listActiveMenu();
    },
  };
}
