import { logger } from '../../shared/logger/index.js';
import { catalogErrors } from './catalog.errors.js';
import { CATALOG_EVENTS, catalogEvents } from './catalog.events.js';
import * as catalogRepository from './catalog.repository.js';
import { imageStorage } from './catalog.storage.js';
import type {
  CreateCategoryInput,
  CreateProductInput,
  ProductImageInput,
  UpdateCategoryInput,
  UpdateProductInput,
} from './catalog.types.js';

/** `isNew` marks files this request wrote, so a failed save can clean them up. */
type StoredImage = { url: string | null; isNew: boolean };

const IMAGE_CLEANUP_FAILED = 'Could not remove a product image';

async function storeImage(image: ProductImageInput | null): Promise<StoredImage> {
  if (image === null) return { url: null, isNew: false };
  if (image.type === 'url') return { url: image.url, isNew: false };

  return { url: await imageStorage.save(image), isNew: true };
}

/** Best effort: a leftover file must never fail a request that already succeeded. */
async function removeImage(url: string | null): Promise<void> {
  if (!url) return;

  try {
    await imageStorage.remove(url);
  } catch (error) {
    logger.warn({ err: error, imageUrl: url }, IMAGE_CLEANUP_FAILED);
  }
}

const discardImage = (stored: StoredImage): Promise<void> =>
  stored.isNew ? removeImage(stored.url) : Promise.resolve();

/** Listener failures must never fail a request that already saved its change. */
function publish(emit: () => void): void {
  try {
    emit();
  } catch (error) {
    logger.error({ err: error }, 'A catalog event listener failed');
  }
}

export function listCategories() {
  return catalogRepository.findCategories();
}

export function listProducts() {
  return catalogRepository.findProducts();
}

/** The current menu. Also used by the bot, so it never depends on the HTTP request. */
export function getMenu() {
  return catalogRepository.findMenu();
}

export async function createCategory(input: CreateCategoryInput) {
  const result = await catalogRepository.createCategory(input);

  if (result.status === 'not_found') throw catalogErrors.categoryNotFound();
  if (result.status === 'name_taken') throw catalogErrors.categoryNameTaken();

  return result.category;
}

export async function updateCategory(id: number, input: UpdateCategoryInput) {
  const result = await catalogRepository.updateCategory(id, input);

  if (result.status === 'not_found') throw catalogErrors.categoryNotFound();
  if (result.status === 'name_taken') throw catalogErrors.categoryNameTaken();

  return result.category;
}

export async function deleteCategory(id: number): Promise<void> {
  const result = await catalogRepository.deleteCategory(id);

  if (result.status === 'not_found') throw catalogErrors.categoryNotFound();
  if (result.status === 'has_products') throw catalogErrors.categoryHasProducts();
}

export async function createProduct({ image, ...data }: CreateProductInput) {
  const stored = await storeImage(image);

  try {
    const result = await catalogRepository.createProduct({ ...data, imageUrl: stored.url });

    if (result.status === 'category_not_found') throw catalogErrors.categoryNotFound();

    publish(() => catalogEvents.emit(CATALOG_EVENTS.productSaved, result.product));
    return result.product;
  } catch (error) {
    await discardImage(stored);

    throw error;
  }
}

/** `image` undefined leaves the current image untouched; null removes it. */
export async function updateProduct(id: string, { image, ...changes }: UpdateProductInput) {
  const stored = image === undefined ? undefined : await storeImage(image);

  try {
    const result = await catalogRepository.updateProduct(
      id,
      stored === undefined ? changes : { ...changes, imageUrl: stored.url },
    );

    if (result.status === 'not_found') throw catalogErrors.productNotFound();
    if (result.status === 'category_not_found') throw catalogErrors.categoryNotFound();

    if (stored && result.previousImageUrl !== stored.url) {
      await removeImage(result.previousImageUrl);
    }

    publish(() => catalogEvents.emit(CATALOG_EVENTS.productSaved, result.product));
    return result.product;
  } catch (error) {
    if (stored) await discardImage(stored);

    throw error;
  }
}

export async function deleteProduct(id: string): Promise<void> {
  const result = await catalogRepository.deleteProduct(id);

  if (result.status === 'not_found') throw catalogErrors.productNotFound();
  if (result.status === 'has_order_items') throw catalogErrors.productHasOrderItems();

  await removeImage(result.imageUrl);
  publish(() => catalogEvents.emit(CATALOG_EVENTS.productDeleted, { id }));
}
