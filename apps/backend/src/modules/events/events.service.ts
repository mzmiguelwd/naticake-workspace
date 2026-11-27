import { getDataScope } from '../../shared/context/index.js';
import { eventsErrors } from './events.errors.js';
import type { EventsRepository } from './events.repository.js';
import type {
  CreateEventInput,
  EventStatusInput,
  ListEventsQuery,
  UpdateEventInput,
} from './events.schemas.js';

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

    create(input: CreateEventInput) {
      return repository.create(input, getDataScope());
    },

    async update(id: string, input: UpdateEventInput) {
      const scope = getDataScope();
      const existing = await repository.findById(id, scope);
      if (!existing) throw eventsErrors.notFound();

      const nextStartsAt = input.startsAt ?? existing.startsAt;
      const nextEndsAt = input.endsAt ?? existing.endsAt;

      if (nextEndsAt <= nextStartsAt) {
        throw eventsErrors.invalidDateRange();
      }

      const updated = await repository.update(id, input, scope);
      if (!updated) throw eventsErrors.notFound();
      return updated;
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
    },
  };
}

export type EventsService = ReturnType<typeof createEventsService>;
