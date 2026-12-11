import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import {
  isForeignKeyViolation,
  isRecordNotFound,
  isUniqueViolation,
} from '../../shared/db/prisma-errors.js';
import type {
  CategoryDto,
  CreateCategoryInput,
  CreateProductInput,
  ProductDto,
  UpdateCategoryInput,
  UpdateProductInput,
} from './catalog.types.js';

const productInclude = { category: true } satisfies Prisma.ProductInclude;

const PRODUCT_ORDER = [
  { category: { sortOrder: 'asc' } },
  { name: 'asc' },
] satisfies Prisma.ProductOrderByWithRelationInput[];

const CATEGORY_ORDER = [
  { sortOrder: 'asc' },
  { name: 'asc' },
] satisfies Prisma.CategoryOrderByWithRelationInput[];

type CategoryRecord = Prisma.CategoryGetPayload<object>;
type ProductRecord = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** Data needed to persist a product. The image is already stored: only its URL arrives. */
export type CreateProductData = Omit<CreateProductInput, 'image'> & { imageUrl: string | null };
export type UpdateProductData = Omit<UpdateProductInput, 'image'> & { imageUrl?: string | null };

export type CategoryMutationResult =
  { status: 'saved'; category: CategoryDto } | { status: 'name_taken' } | { status: 'not_found' };

export type CategoryDeleteResult =
  { status: 'deleted' } | { status: 'not_found' } | { status: 'has_products' };

export type ProductCreateResult =
  { status: 'created'; product: ProductDto } | { status: 'category_not_found' };

export type ProductUpdateResult =
  | { status: 'updated'; product: ProductDto; previousImageUrl: string | null }
  | { status: 'not_found' }
  | { status: 'category_not_found' };

export type ProductDeleteResult =
  | { status: 'deleted'; imageUrl: string | null }
  | { status: 'not_found' }
  | { status: 'has_order_items' };

const toCategoryDto = ({ id, name, sortOrder }: CategoryRecord): CategoryDto => ({
  id,
  name,
  sortOrder,
});

/** Prisma returns price as Decimal: the API exposes it as a number. */
const toProductDto = (record: ProductRecord): ProductDto => ({
  id: record.id,
  name: record.name,
  description: record.description,
  price: Number(record.price),
  imageUrl: record.imageUrl,
  prepTimeMinutes: record.prepTimeMinutes,
  isActive: record.isActive,
  availableOnWhatsApp: record.availableOnWhatsApp,
  categoryId: record.categoryId,
  category: toCategoryDto(record.category),
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

export async function findCategories(): Promise<CategoryDto[]> {
  const categories = await prisma.category.findMany({ orderBy: CATEGORY_ORDER });

  return categories.map(toCategoryDto);
}

export async function findProducts(): Promise<ProductDto[]> {
  const products = await prisma.product.findMany({
    include: productInclude,
    orderBy: PRODUCT_ORDER,
  });

  return products.map(toProductDto);
}

/**
 * Only active products, ordered by category and then by name. `whatsAppOnly` also drops the
 * products sold only at the store.
 */
export async function findMenu({ whatsAppOnly = false } = {}): Promise<ProductDto[]> {
  const products = await prisma.product.findMany({
    where: { isActive: true, ...(whatsAppOnly ? { availableOnWhatsApp: true } : {}) },
    include: productInclude,
    orderBy: PRODUCT_ORDER,
  });

  return products.map(toProductDto);
}

/** Two concurrent requests can use the same name: the unique index is the final guard. */
export async function createCategory(input: CreateCategoryInput): Promise<CategoryMutationResult> {
  try {
    const category = await prisma.category.create({ data: input });

    return { status: 'saved', category: toCategoryDto(category) };
  } catch (error) {
    if (isUniqueViolation(error)) return { status: 'name_taken' };

    throw error;
  }
}

export async function updateCategory(
  id: number,
  input: UpdateCategoryInput,
): Promise<CategoryMutationResult> {
  try {
    const category = await prisma.category.update({ where: { id }, data: input });

    return { status: 'saved', category: toCategoryDto(category) };
  } catch (error) {
    if (isUniqueViolation(error)) return { status: 'name_taken' };
    if (isRecordNotFound(error)) return { status: 'not_found' };

    throw error;
  }
}

/** The count guards the normal case; the foreign key covers a product created in between. */
export async function deleteCategory(id: number): Promise<CategoryDeleteResult> {
  if ((await prisma.product.count({ where: { categoryId: id } })) > 0) {
    return { status: 'has_products' };
  }

  try {
    await prisma.category.delete({ where: { id } });

    return { status: 'deleted' };
  } catch (error) {
    if (isForeignKeyViolation(error)) return { status: 'has_products' };
    if (isRecordNotFound(error)) return { status: 'not_found' };

    throw error;
  }
}

export async function createProduct(data: CreateProductData): Promise<ProductCreateResult> {
  try {
    const product = await prisma.product.create({
      data: { ...data, description: data.description ?? null },
      include: productInclude,
    });

    return { status: 'created', product: toProductDto(product) };
  } catch (error) {
    // The only foreign key a product write can break is its category.
    if (isForeignKeyViolation(error)) return { status: 'category_not_found' };

    throw error;
  }
}

/** Returns the previous image URL so the caller can remove the replaced file. */
export async function updateProduct(
  id: string,
  data: UpdateProductData,
): Promise<ProductUpdateResult> {
  const current = await prisma.product.findUnique({ where: { id }, select: { imageUrl: true } });
  if (!current) return { status: 'not_found' };

  try {
    const product = await prisma.product.update({ where: { id }, data, include: productInclude });

    return {
      status: 'updated',
      product: toProductDto(product),
      previousImageUrl: current.imageUrl,
    };
  } catch (error) {
    if (isForeignKeyViolation(error)) return { status: 'category_not_found' };
    if (isRecordNotFound(error)) return { status: 'not_found' };

    throw error;
  }
}

/** Products with order history are never deleted. */
export async function deleteProduct(id: string): Promise<ProductDeleteResult> {
  if ((await prisma.orderItem.count({ where: { productId: id } })) > 0) {
    return { status: 'has_order_items' };
  }

  try {
    const { imageUrl } = await prisma.product.delete({ where: { id } });

    return { status: 'deleted', imageUrl };
  } catch (error) {
    if (isForeignKeyViolation(error)) return { status: 'has_order_items' };
    if (isRecordNotFound(error)) return { status: 'not_found' };

    throw error;
  }
}
