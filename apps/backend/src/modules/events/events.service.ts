import { httpErrors } from '../../shared/errors/app-error.js';
import { EVENT_ERROR_CODES, EVENT_MESSAGES } from './events.constants.js';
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
      return repository.findMany({ status });
    },

    async getById(id: string) {
      const event = await repository.findById(id);
      if (!event) throw httpErrors.notFound(EVENT_ERROR_CODES.notFound, EVENT_MESSAGES.notFound);
      return event;
    },

    create(input: CreateEventInput) {
      return repository.create(input);
    },

    async update(id: string, input: UpdateEventInput) {
      const existing = await repository.findById(id);
      if (!existing) throw httpErrors.notFound(EVENT_ERROR_CODES.notFound, EVENT_MESSAGES.notFound);

      const nextStartsAt = input.startsAt ?? existing.startsAt;
      const nextEndsAt = input.endsAt ?? existing.endsAt;

      if (nextEndsAt <= nextStartsAt) {
        throw httpErrors.badRequest(
          EVENT_ERROR_CODES.invalidDateRange,
          EVENT_MESSAGES.invalidDateRange,
        );
      }

      return repository.update(id, input);
    },

    async updateStatus(id: string, status: EventStatusInput) {
      const existing = await repository.findById(id);
      if (!existing) throw httpErrors.notFound(EVENT_ERROR_CODES.notFound, EVENT_MESSAGES.notFound);

      return repository.updateStatus(id, status);
    },

    async remove(id: string) {
      const existing = await repository.findById(id);
      if (!existing) {
        throw httpErrors.notFound(EVENT_ERROR_CODES.notFound, EVENT_MESSAGES.notFound);
      }

      if (existing._count.orders > 0) {
        throw httpErrors.conflict(EVENT_ERROR_CODES.hasOrders, EVENT_MESSAGES.hasOrders);
      }

      await repository.remove(id);
    },
  };
}

export type EventsService = ReturnType<typeof createEventsService>;
