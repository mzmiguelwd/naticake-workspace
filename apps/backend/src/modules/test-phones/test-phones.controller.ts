import type { Request, Response } from 'express';

import {
  createTestPhoneSchema,
  phoneSchema,
  updateTestPhoneSchema,
} from './test-phones.schemas.js';
import type { TestPhonesService } from './test-phones.service.js';

export function createTestPhonesController(service: TestPhonesService) {
  return {
    async list(_req: Request, res: Response) {
      res.json({ items: await service.list() });
    },
    async create(req: Request, res: Response) {
      const input = createTestPhoneSchema.parse(req.body);
      res.status(201).json(await service.create(input.phone, input.label ?? null));
    },
    async update(req: Request, res: Response) {
      const phone = phoneSchema.parse(req.params.phone);
      const { label } = updateTestPhoneSchema.parse(req.body);
      res.json(await service.updateLabel(phone, label));
    },
    async remove(req: Request, res: Response) {
      await service.remove(phoneSchema.parse(req.params.phone));
      res.status(204).end();
    },
  };
}
export type TestPhonesController = ReturnType<typeof createTestPhonesController>;
