import type { Request, Response } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  createProductSchema,
  productIdParamSchema,
  updateCategorySchema,
  updateProductSchema,
} from './catalog.schemas.js';
import type { ProductService } from './catalog.service.js';
import * as catalogService from './catalog.service.js';

export function createCatalogController(productService: ProductService) {
  return {
    async listCategories(_req: Request, res: Response): Promise<void> {
      res.status(HTTP_STATUS.ok).json(await catalogService.listCategories());
    },

    async createCategory(req: Request, res: Response): Promise<void> {
      const input = createCategorySchema.parse(req.body);

      res.status(HTTP_STATUS.created).json(await catalogService.createCategory(input));
    },

    async updateCategory(req: Request, res: Response): Promise<void> {
      const { id } = categoryIdParamSchema.parse(req.params);
      const input = updateCategorySchema.parse(req.body);

      res.status(HTTP_STATUS.ok).json(await catalogService.updateCategory(id, input));
    },

    async deleteCategory(req: Request, res: Response): Promise<void> {
      const { id } = categoryIdParamSchema.parse(req.params);

      await catalogService.deleteCategory(id);
      res.status(HTTP_STATUS.noContent).end();
    },

    async listProducts(_req: Request, res: Response): Promise<void> {
      res.status(HTTP_STATUS.ok).json(await catalogService.listProducts());
    },

    async createProduct(req: Request, res: Response): Promise<void> {
      const input = createProductSchema.parse(req.body);

      res.status(HTTP_STATUS.created).json(await productService.createProduct(input));
    },

    async updateProduct(req: Request, res: Response): Promise<void> {
      const { id } = productIdParamSchema.parse(req.params);
      const input = updateProductSchema.parse(req.body);

      res.status(HTTP_STATUS.ok).json(await productService.updateProduct(id, input));
    },

    async deleteProduct(req: Request, res: Response): Promise<void> {
      const { id } = productIdParamSchema.parse(req.params);

      await productService.deleteProduct(id);
      res.status(HTTP_STATUS.noContent).end();
    },

    async getMenu(_req: Request, res: Response): Promise<void> {
      res.status(HTTP_STATUS.ok).json(await catalogService.getMenu());
    },
  };
}

export type CatalogController = ReturnType<typeof createCatalogController>;
