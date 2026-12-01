import type { Request, Response } from 'express';

import { httpErrors } from '../../shared/errors/app-error.js';
import {
  comboIdParamSchema,
  createComboSchema,
  listCombosQuerySchema,
  updateComboSchema,
} from './combos.schemas.js';
import { combosService } from './combos.service.js';

function throwValidation(message?: string): never {
  throw httpErrors.unprocessable('VALIDATION_ERROR', message ?? 'Datos inválidos.');
}

export function createCombosController() {
  return {
    async list(req: Request, res: Response): Promise<void> {
      const parsed = listCombosQuerySchema.safeParse(req.query);
      if (!parsed.success) throwValidation(parsed.error.issues[0]?.message);

      const data = await combosService.list(parsed.data);
      res.status(200).json({ data });
    },

    async detail(req: Request, res: Response): Promise<void> {
      const parsed = comboIdParamSchema.safeParse(req.params);
      if (!parsed.success) throwValidation(parsed.error.issues[0]?.message);

      const data = await combosService.getById(parsed.data.id);
      res.status(200).json({ data });
    },

    async create(req: Request, res: Response): Promise<void> {
      const parsed = createComboSchema.safeParse(req.body);
      if (!parsed.success) throwValidation(parsed.error.issues[0]?.message);

      const data = await combosService.create(parsed.data);
      res.status(201).json({ data });
    },

    async update(req: Request, res: Response): Promise<void> {
      const params = comboIdParamSchema.safeParse(req.params);
      if (!params.success) throwValidation(params.error.issues[0]?.message);

      const body = updateComboSchema.safeParse(req.body);
      if (!body.success) throwValidation(body.error.issues[0]?.message);

      const data = await combosService.update(params.data.id, body.data);
      res.status(200).json({ data });
    },

    async remove(req: Request, res: Response): Promise<void> {
      const params = comboIdParamSchema.safeParse(req.params);
      if (!params.success) throwValidation(params.error.issues[0]?.message);

      await combosService.remove(params.data.id);
      res.status(204).send();
    },
  };
}

export type CombosController = ReturnType<typeof createCombosController>;
