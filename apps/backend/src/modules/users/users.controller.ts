import type { Request, Response } from 'express';

import * as usersService from './users.service.js';
import {
  parseCreateUserBody,
  parseUpdateUserBody,
  parseUpdateUserStatusBody,
  parseUserListQuery,
} from './users.schemas.js';

function getUserId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== 'string' || !id.trim()) {
    throw new Error('Invalid user ID parameter');
  }

  return id;
}

export function createUsersController() {
  return {
    async list(req: Request, res: Response) {
      const filters = parseUserListQuery(req.query);
      const result = await usersService.listUsers(filters);

      return res.status(200).json(result);
    },

    async create(req: Request, res: Response) {
      const input = parseCreateUserBody(req.body);
      const user = await usersService.createUser(input);

      return res.status(201).json({ user });
    },

    async listRoles(_req: Request, res: Response) {
      const roles = await usersService.listAssignableRoles();

      return res.status(200).json({ roles });
    },

    async update(req: Request, res: Response) {
      const input = parseUpdateUserBody(req.body);
      const user = await usersService.updateUser(getUserId(req), input);
      return res.status(200).json({ user });
    },

    async updateStatus(req: Request, res: Response) {
      const input = parseUpdateUserStatusBody(req.body);
      const user = await usersService.updateUserStatus(getUserId(req), input.isActive);

      return res.status(200).json({ user });
    },
  };
}
