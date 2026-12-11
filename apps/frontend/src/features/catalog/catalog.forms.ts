import {
  CATALOG_MESSAGES,
  CATEGORY_NAME_MAX_LENGTH,
  DEFAULT_PREP_TIME_MINUTES,
  PREP_TIME_MAX_MINUTES,
  PREP_TIME_MIN_MINUTES,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_PRICE_PATTERN,
} from './catalog.constants';
import type { Category, CategoryPayload, Product, ProductPayload } from './catalog.types';

const DEFAULT_SORT_ORDER = '0';
const PRICE_DECIMALS = 2;

/** Form state keeps every field as text, exactly as the inputs hold it. */
export type CategoryForm = { name: string; sortOrder: string };

export type ProductForm = {
  name: string;
  description: string;
  price: string;
  categoryId: string;
  prepTimeMinutes: string;
  isActive: boolean;
  availableOnWhatsApp: boolean;
  imageUrl: string;
  imageData: string;
};

export function emptyCategoryForm(): CategoryForm {
  return { name: '', sortOrder: DEFAULT_SORT_ORDER };
}

export function categoryToForm(category: Category): CategoryForm {
  return { name: category.name, sortOrder: String(category.sortOrder) };
}

export function emptyProductForm(categories: Category[], categoryId?: number): ProductForm {
  const initialCategoryId = categoryId ?? categories[0]?.id;

  return {
    name: '',
    description: '',
    price: '',
    categoryId: initialCategoryId ? String(initialCategoryId) : '',
    prepTimeMinutes: DEFAULT_PREP_TIME_MINUTES,
    isActive: true,
    availableOnWhatsApp: true,
    imageUrl: '',
    imageData: '',
  };
}

export function productToForm(product: Product): ProductForm {
  return {
    name: product.name,
    description: product.description ?? '',
    price: product.price.toFixed(PRICE_DECIMALS),
    categoryId: String(product.categoryId),
    prepTimeMinutes: String(product.prepTimeMinutes),
    isActive: product.isActive,
    availableOnWhatsApp: product.availableOnWhatsApp,
    imageUrl: product.imageUrl ?? '',
    imageData: '',
  };
}

/** Pads the price to two decimals when the field loses focus. */
export function formatPriceInput(price: string): string {
  const value = Number(price);
  return price && Number.isFinite(value) ? value.toFixed(PRICE_DECIMALS) : price;
}

/** Throws an Error whose message is shown to the user. */
export function buildCategoryPayload(form: CategoryForm): CategoryPayload {
  const name = form.name.trim();

  if (!name || name.length > CATEGORY_NAME_MAX_LENGTH) {
    throw new Error(CATALOG_MESSAGES.categoryNameInvalid);
  }

  return { name, sortOrder: Number(form.sortOrder) };
}

/** Throws an Error whose message is shown to the user. */
export function buildProductPayload(form: ProductForm): ProductPayload {
  const name = form.name.trim();
  const price = Number(form.price);
  const categoryId = Number(form.categoryId);
  const prepTimeMinutes = Number(form.prepTimeMinutes);

  if (!name || name.length > PRODUCT_NAME_MAX_LENGTH) {
    throw new Error(CATALOG_MESSAGES.productNameInvalid);
  }

  if (!PRODUCT_PRICE_PATTERN.test(form.price) || !Number.isFinite(price) || price <= 0) {
    throw new Error(CATALOG_MESSAGES.priceInvalid);
  }

  if (
    !Number.isInteger(prepTimeMinutes) ||
    prepTimeMinutes < PREP_TIME_MIN_MINUTES ||
    prepTimeMinutes > PREP_TIME_MAX_MINUTES
  ) {
    throw new Error(CATALOG_MESSAGES.prepTimeInvalid);
  }

  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new Error(CATALOG_MESSAGES.categoryRequired);
  }

  return {
    name,
    description: form.description.trim() || null,
    price,
    categoryId,
    prepTimeMinutes,
    isActive: form.isActive,
    availableOnWhatsApp: form.availableOnWhatsApp,
    ...(form.imageData ? { image: form.imageData } : {}),
    ...(form.imageUrl && !form.imageData ? { imageUrl: form.imageUrl } : {}),
  };
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
