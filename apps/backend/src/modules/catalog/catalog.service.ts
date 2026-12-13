import { logger } from '../../shared/logger/index.js';
import { catalogErrors } from './catalog.errors.js';
import { CATALOG_EVENTS, catalogEvents } from './catalog.events.js';
import { createImageLifecycle } from './catalog.images.js';
import * as catalogRepository from './catalog.repository.js';
import type { ImageStorage } from './catalog.storage.js';
import type {
  CreateCategoryInput,
  CreateProductInput,
  UpdateCategoryInput,
  UpdateProductInput,
} from './catalog.types.js';

const IMAGE_CLEANUP_FAILED = 'Could not remove a product image';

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
/** What the POS sells: every active product. */
export function getMenu() {
  return catalogRepository.findMenu();
}

/** What the WhatsApp bot (guided flow and LLM) sells: active products not kept for the store. */
export function getWhatsAppMenu() {
  return catalogRepository.findMenu({ whatsAppOnly: true });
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

/** Product writes, which also store and clean up images. */
export function createProductService(storage: ImageStorage) {
  const images = createImageLifecycle(storage, { cleanupFailedMessage: IMAGE_CLEANUP_FAILED });

  return {
    async createProduct({ image, ...data }: CreateProductInput) {
      const stored = await images.store(image);

      try {
        const result = await catalogRepository.createProduct({ ...data, imageUrl: stored.url });

        if (result.status === 'category_not_found') throw catalogErrors.categoryNotFound();

        publish(() => catalogEvents.emit(CATALOG_EVENTS.productSaved, result.product));
        return result.product;
      } catch (error) {
        await images.discard(stored);

        throw error;
      }
    },

    /** `image` undefined leaves the current image untouched; null removes it. */
    async updateProduct(id: string, { image, ...changes }: UpdateProductInput) {
      const stored = image === undefined ? undefined : await images.store(image);

      try {
        const result = await catalogRepository.updateProduct(
          id,
          stored === undefined ? changes : { ...changes, imageUrl: stored.url },
        );

        if (result.status === 'not_found') throw catalogErrors.productNotFound();
        if (result.status === 'category_not_found') throw catalogErrors.categoryNotFound();

        if (stored && result.previousImageUrl !== stored.url) {
          await images.remove(result.previousImageUrl);
        }

        publish(() => catalogEvents.emit(CATALOG_EVENTS.productSaved, result.product));
        return result.product;
      } catch (error) {
        if (stored) await images.discard(stored);

        throw error;
      }
    },

    async deleteProduct(id: string): Promise<void> {
      const result = await catalogRepository.deleteProduct(id);

      if (result.status === 'not_found') throw catalogErrors.productNotFound();
      if (result.status === 'has_order_items') throw catalogErrors.productHasOrderItems();

      await images.remove(result.imageUrl);
      publish(() => catalogEvents.emit(CATALOG_EVENTS.productDeleted, { id }));
    },
  };
}

export type ProductService = ReturnType<typeof createProductService>;
