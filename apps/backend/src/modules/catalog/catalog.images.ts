import { logger } from '../../shared/logger/index.js';
import type { ImageStorage } from './catalog.storage.js';
import type { ProductImageInput } from './catalog.types.js';

/** `isNew` marks files this request wrote, so a failed save can clean them up. */
export type StoredImage = { url: string | null; isNew: boolean };

export interface ImageLifecycle {
  /** Saves an upload, keeps an existing URL, or clears the image (null). */
  store(image: ProductImageInput | null): Promise<StoredImage>;
  /** Best effort: a leftover file must never fail a request that already succeeded. */
  remove(url: string | null): Promise<void>;
  /** Removes the file only if this request wrote it (rollback after a failed save). */
  discard(stored: StoredImage): Promise<void>;
}

/** Shared by products and events: store, replace and clean up images in one place. */
export function createImageLifecycle(
  storage: ImageStorage,
  options: { folder?: string; cleanupFailedMessage: string },
): ImageLifecycle {
  async function remove(url: string | null): Promise<void> {
    if (!url) return;
    try {
      await storage.remove(url);
    } catch (error) {
      logger.warn({ err: error, imageUrl: url }, options.cleanupFailedMessage);
    }
  }

  return {
    async store(image) {
      if (image === null) return { url: null, isNew: false };
      if (image.type === 'url') return { url: image.url, isNew: false };
      const url = options.folder
        ? await storage.save(image, options.folder)
        : await storage.save(image);
      return { url, isNew: true };
    },
    remove,
    discard: (stored) => (stored.isNew ? remove(stored.url) : Promise.resolve()),
  };
}
