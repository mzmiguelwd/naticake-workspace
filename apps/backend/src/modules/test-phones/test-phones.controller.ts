import type { Request, Response } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  createTestPhoneSchema,
  testPhoneParamsSchema,
  updateTestPhoneSchema,
} from './test-phones.schemas.js';
import type { TestPhonesService } from './test-phones.service.js';

export function createTestPhonesController(service: TestPhonesService) {
  return {
    async list(_req: Request, res: Response) {
      res.status(HTTP_STATUS.ok).json({ items: await service.list() });
    },
    async create(req: Request, res: Response) {
      const input = createTestPhoneSchema.parse(req.body);
      res.status(HTTP_STATUS.created).json(await service.create(input.phone, input.label ?? null));
    },
    async update(req: Request, res: Response) {
      const { phone } = testPhoneParamsSchema.parse(req.params);
      const { label } = updateTestPhoneSchema.parse(req.body);
      res.status(HTTP_STATUS.ok).json(await service.updateLabel(phone, label));
    },
    async remove(req: Request, res: Response) {
      const { phone } = testPhoneParamsSchema.parse(req.params);
      await service.remove(phone);
      res.status(HTTP_STATUS.noContent).end();
    },
  };
}

export type TestPhonesController = ReturnType<typeof createTestPhonesController>;
