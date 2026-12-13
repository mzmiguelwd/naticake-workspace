import type { Request, Response } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  comboIdParamSchema,
  createComboSchema,
  listCombosQuerySchema,
  updateComboSchema,
} from './combos.schemas.js';
import { combosService } from './combos.service.js';

/** Invalid input throws a ZodError: the global handler answers 422 with errors per field. */
export function createCombosController() {
  return {
    async list(req: Request, res: Response): Promise<void> {
      const query = listCombosQuerySchema.parse(req.query);
      res.status(HTTP_STATUS.ok).json({ data: await combosService.list(query) });
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { id } = comboIdParamSchema.parse(req.params);
      res.status(HTTP_STATUS.ok).json({ data: await combosService.getById(id) });
    },

    async create(req: Request, res: Response): Promise<void> {
      const input = createComboSchema.parse(req.body);
      res.status(HTTP_STATUS.created).json({ data: await combosService.create(input) });
    },

    async update(req: Request, res: Response): Promise<void> {
      const { id } = comboIdParamSchema.parse(req.params);
      const input = updateComboSchema.parse(req.body);
      res.status(HTTP_STATUS.ok).json({ data: await combosService.update(id, input) });
    },

    async remove(req: Request, res: Response): Promise<void> {
      const { id } = comboIdParamSchema.parse(req.params);
      await combosService.remove(id);
      res.status(HTTP_STATUS.noContent).end();
    },
  };
}

export type CombosController = ReturnType<typeof createCombosController>;
