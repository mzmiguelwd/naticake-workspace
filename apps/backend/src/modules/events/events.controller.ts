import type { Request, Response } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema,
  updateEventStatusSchema,
} from './events.schemas.js';
import type { EventsService } from './events.service.js';

export function createEventsController(eventsService: EventsService) {
  return {
    async list(req: Request, res: Response): Promise<void> {
      const query = listEventsQuerySchema.parse(req.query);
      const events = await eventsService.list(query);

      res.status(HTTP_STATUS.ok).json(events);
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { id } = eventIdParamSchema.parse(req.params);
      const event = await eventsService.getById(id);

      res.status(HTTP_STATUS.ok).json(event);
    },

    async create(req: Request, res: Response): Promise<void> {
      const input = createEventSchema.parse(req.body);
      const event = await eventsService.create(input);

      res.status(HTTP_STATUS.created).json(event);
    },

    async update(req: Request, res: Response): Promise<void> {
      const { id } = eventIdParamSchema.parse(req.params);
      const input = updateEventSchema.parse(req.body);
      const event = await eventsService.update(id, input);

      res.status(HTTP_STATUS.ok).json(event);
    },

    async updateStatus(req: Request, res: Response): Promise<void> {
      const { id } = eventIdParamSchema.parse(req.params);
      const { status } = updateEventStatusSchema.parse(req.body);
      const event = await eventsService.updateStatus(id, status);

      res.status(HTTP_STATUS.ok).json(event);
    },

    async remove(req: Request, res: Response): Promise<void> {
      const { id } = eventIdParamSchema.parse(req.params);
      await eventsService.remove(id);

      res.status(HTTP_STATUS.noContent).send();
    },
  };
}

export type EventsController = ReturnType<typeof createEventsController>;
