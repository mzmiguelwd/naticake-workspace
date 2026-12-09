import { getDataScope } from '../../shared/context/index.js';
import {
  createImageLifecycle,
  type ImageStorage,
  unconfiguredImageStorage,
} from '../catalog/index.js';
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

export function createEventsService(
  repository: EventsRepository,
  storage: ImageStorage = unconfiguredImageStorage,
) {
  const images = createImageLifecycle(storage, {
    folder: EVENTS_STORAGE_FOLDER,
    cleanupFailedMessage: IMAGE_CLEANUP_FAILED,
  });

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
      const stored = await images.store(image ?? null);

      try {
        return await repository.create({ ...data, imageUrl: stored.url }, getDataScope());
      } catch (error) {
        await images.discard(stored);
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

      const stored = image === undefined ? undefined : await images.store(image);

      try {
        const updated = await repository.update(
          id,
          stored === undefined ? changes : { ...changes, imageUrl: stored.url },
          scope,
        );
        if (!updated) throw eventsErrors.notFound();

        if (stored && existing.imageUrl !== stored.url) {
          await images.remove(existing.imageUrl);
        }

        return updated;
      } catch (error) {
        if (stored) await images.discard(stored);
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

      await images.remove(result.imageUrl);
    },
  };
}

export type EventsService = ReturnType<typeof createEventsService>;
