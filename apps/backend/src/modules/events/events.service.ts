import { getDataScope } from '../../shared/context/index.js';
import { logger } from '../../shared/logger/index.js';
import { imageStorage } from '../catalog/catalog.storage.js';
import type { ProductImageInput } from '../catalog/catalog.types.js';
import { eventsErrors } from './events.errors.js';
import type { EventsRepository } from './events.repository.js';
import type {
  CreateEventInput,
  EventStatusInput,
  ListEventsQuery,
  UpdateEventInput,
} from './events.schemas.js';

const EVENTS_STORAGE_FOLDER = 'events';
const IMAGE_CLEANUP_FAILED = 'Could not remove an event image';

type StoredImage = { url: string | null; isNew: boolean };

async function storeEventImage(image: ProductImageInput | null | undefined): Promise<StoredImage> {
  if (!image) return { url: null, isNew: false };
  if (image.type === 'url') return { url: image.url, isNew: false };

  return { url: await imageStorage.save(image, EVENTS_STORAGE_FOLDER), isNew: true };
}

async function removeEventImage(url: string | null): Promise<void> {
  if (!url) return;

  try {
    await imageStorage.remove(url);
  } catch (error) {
    logger.warn({ err: error, imageUrl: url }, IMAGE_CLEANUP_FAILED);
  }
}

const discardEventImage = (stored: StoredImage): Promise<void> =>
  stored.isNew ? removeEventImage(stored.url) : Promise.resolve();

export function createEventsService(repository: EventsRepository) {
  return {
    list(query: ListEventsQuery) {
      const status = query.onlyActive ? 'ACTIVE' : query.status;
      return repository.findMany({ status }, getDataScope());
    },

    async getById(id: string) {
      const event = await repository.findById(id, getDataScope());
      if (!event) throw eventsErrors.notFound();
      return event;
    },

    async create({ image, ...data }: CreateEventInput) {
      const stored = await storeEventImage(image);

      try {
        return await repository.create({ ...data, imageUrl: stored.url }, getDataScope());
      } catch (error) {
        await discardEventImage(stored);
        throw error;
      }
    },

    async update(id: string, { image, ...changes }: UpdateEventInput) {
      const scope = getDataScope();
      const existing = await repository.findById(id, scope);
      if (!existing) throw eventsErrors.notFound();

      const nextStartsAt = changes.startsAt ?? existing.startsAt;
      const nextEndsAt = changes.endsAt ?? existing.endsAt;

      if (nextEndsAt <= nextStartsAt) {
        throw eventsErrors.invalidDateRange();
      }

      const stored = image === undefined ? undefined : await storeEventImage(image);

      try {
        const updated = await repository.update(
          id,
          stored === undefined ? changes : { ...changes, imageUrl: stored.url },
          scope,
        );
        if (!updated) throw eventsErrors.notFound();

        if (stored && existing.imageUrl !== stored.url) {
          await removeEventImage(existing.imageUrl);
        }

        return updated;
      } catch (error) {
        if (stored) await discardEventImage(stored);
        throw error;
      }
    },

    async updateStatus(id: string, status: EventStatusInput) {
      const updated = await repository.updateStatus(id, status, getDataScope());
      if (!updated) throw eventsErrors.notFound();
      return updated;
    },

    async remove(id: string) {
      const result = await repository.remove(id);
      if (result.status === 'not_found') throw eventsErrors.notFound();
      if (result.status === 'has_orders') throw eventsErrors.hasOrders();

      await removeEventImage(result.imageUrl);
    },
  };
}

export type EventsService = ReturnType<typeof createEventsService>;
