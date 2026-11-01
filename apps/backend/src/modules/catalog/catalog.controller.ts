import type { NextFunction, Request, Response } from 'express';

import { httpErrors } from '../../shared/errors/app-error.js';
import type { CatalogService } from './catalog.service.js';

function parseCategoryId(value: string | string[] | undefined): number {
  const id = typeof value === 'string' ? Number(value) : Number.NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw httpErrors.unprocessable('VALIDATION_ERROR', 'El id de la categoría no es válido', [
      { field: 'id', message: 'Debe ser un entero positivo' },
    ]);
  }
  return id;
}

export function createCatalogController(service: CatalogService) {
  return {
    async listCategories(_req: Request, res: Response, next: NextFunction) {
      try {
        const categories = await service.listCategories();
        res.status(200).json(categories);
      } catch (error) {
        next(error);
      }
    },

    async createCategory(req: Request, res: Response, next: NextFunction) {
      try {
        const category = await service.createCategory(req.body);
        res.status(201).json(category);
      } catch (error) {
        next(error);
      }
    },

    async updateCategory(req: Request, res: Response, next: NextFunction) {
      try {
        const categoryId = parseCategoryId(req.params.id);
        const category = await service.updateCategory(categoryId, req.body);
        res.status(200).json(category);
      } catch (error) {
        next(error);
      }
    },

    async deleteCategory(req: Request, res: Response, next: NextFunction) {
      try {
        const categoryId = parseCategoryId(req.params.id);
        await service.deleteCategory(categoryId);
        res.status(204).send();
      } catch (error) {
        next(error);
      }
    },

    async listProducts(_req: Request, res: Response, next: NextFunction) {
      try {
        const products = await service.listProducts();
        res.status(200).json(products);
      } catch (error) {
        next(error);
      }
    },

    async createProduct(req: Request, res: Response, next: NextFunction) {
      try {
        const product = await service.createProduct(req.body);
        res.status(201).json(product);
      } catch (error) {
        next(error);
      }
    },

    async updateProduct(req: Request, res: Response, next: NextFunction) {
      try {
        const productId = String(req.params.id);
        const product = await service.updateProduct(productId, req.body);
        res.status(200).json(product);
      } catch (error) {
        next(error);
      }
    },

    async deleteProduct(req: Request, res: Response, next: NextFunction) {
      try {
        const productId = String(req.params.id);
        await service.deleteProduct(productId);
        res.status(204).send();
      } catch (error) {
        next(error);
      }
    },

    async getMenu(_req: Request, res: Response, next: NextFunction) {
      try {
        const menu = await service.getMenu();
        res.status(200).json(menu);
      } catch (error) {
        next(error);
      }
    },
  };
}
