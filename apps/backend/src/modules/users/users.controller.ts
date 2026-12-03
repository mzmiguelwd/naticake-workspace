import type { Request, Response } from 'express';

import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  updateUserStatusSchema,
  userIdParamsSchema,
} from './users.schemas.js';
import * as usersService from './users.service.js';

export function createUsersController() {
  return {
    async getMe(req: Request, res: Response) {
      if (!req.user) throw httpErrors.unauthorized();

      const user = await usersService.getUserProfile(req.user.id);

      res.setHeader('Cache-Control', 'no-store');
      return res.status(HTTP_STATUS.ok).json({ user });
    },

    async list(req: Request, res: Response) {
      const filters = listUsersQuerySchema.parse(req.query);
      const result = await usersService.listUsers(filters);

      return res.status(HTTP_STATUS.ok).json(result);
    },

    async listRoles(_req: Request, res: Response) {
      const roles = await usersService.listAssignableRoles();

      return res.status(HTTP_STATUS.ok).json({ roles });
    },

    async create(req: Request, res: Response) {
      const input = createUserSchema.parse(req.body);
      const user = await usersService.createUser(input);

      return res.status(HTTP_STATUS.created).json({ user });
    },

    async update(req: Request, res: Response) {
      const { id } = userIdParamsSchema.parse(req.params);
      const input = updateUserSchema.parse(req.body);
      const user = await usersService.updateUser(id, input);

      return res.status(HTTP_STATUS.ok).json({ user });
    },

    async updateStatus(req: Request, res: Response) {
      const { id } = userIdParamsSchema.parse(req.params);
      const { isActive } = updateUserStatusSchema.parse(req.body);
      const user = await usersService.updateUserStatus(id, isActive);

      return res.status(HTTP_STATUS.ok).json({ user });
    },

    async remove(req: Request, res: Response) {
      if (!req.user) throw httpErrors.unauthorized();

      const { id } = userIdParamsSchema.parse(req.params);
      await usersService.deleteUser(id, req.user.id);

      return res.status(HTTP_STATUS.noContent).send();
    },
  };
}
