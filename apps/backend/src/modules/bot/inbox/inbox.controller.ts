import type { Request, Response } from 'express';

import { getDataScope } from '../../../shared/context/index.js';
import { httpErrors } from '../../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../../shared/http/http-status.js';
import {
  inboxIdParamSchema,
  inboxListQuerySchema,
  inboxMediaParamSchema,
  inboxReplySchema,
} from './inbox.schemas.js';
import type { InboxService } from './inbox.service.js';

export function createInboxController(service: InboxService) {
  return {
    async list(req: Request, res: Response): Promise<void> {
      const { status } = inboxListQuerySchema.parse(req.query);
      res.status(HTTP_STATUS.ok).json(await service.list(getDataScope().isTest, status));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { id } = inboxIdParamSchema.parse(req.params);
      res.status(HTTP_STATUS.ok).json(await service.get(id, getDataScope().isTest));
    },

    /** Streamed from WhatsApp; never cached by the browser or any proxy. */
    async media(req: Request, res: Response): Promise<void> {
      const { id, messageId } = inboxMediaParamSchema.parse(req.params);
      const file = await service.media(id, messageId, getDataScope().isTest);
      res
        .status(HTTP_STATUS.ok)
        .set({
          'Content-Type': file.mimeType,
          'Content-Disposition': 'inline',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        .send(file.data);
    },

    async take(req: Request, res: Response): Promise<void> {
      const { id } = inboxIdParamSchema.parse(req.params);
      await service.take(id, getDataScope().isTest);
      res.status(HTTP_STATUS.noContent).end();
    },

    async reply(req: Request, res: Response): Promise<void> {
      const { id } = inboxIdParamSchema.parse(req.params);
      const { text } = inboxReplySchema.parse(req.body);
      if (!req.user) throw httpErrors.unauthorized();
      await service.reply(id, getDataScope().isTest, text, {
        id: req.user.id,
        name: req.user.name,
      });
      res.status(HTTP_STATUS.noContent).end();
    },

    async release(req: Request, res: Response): Promise<void> {
      const { id } = inboxIdParamSchema.parse(req.params);
      await service.release(id, getDataScope().isTest);
      res.status(HTTP_STATUS.noContent).end();
    },
  };
}

export type InboxController = ReturnType<typeof createInboxController>;
