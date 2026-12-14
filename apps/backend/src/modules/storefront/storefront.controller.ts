import type { Request, Response } from 'express';

import { STOREFRONT_CACHE_SECONDS } from './storefront.constants.js';
import type { StorefrontService } from './storefront.service.js';

export function createStorefrontController(service: StorefrontService) {
  return {
    /** GET /storefront: the public menu, combos and opening hours. No sign-in. */
    async view(_req: Request, res: Response): Promise<void> {
      const view = await service.getView();
      res.setHeader('Cache-Control', `public, max-age=${STOREFRONT_CACHE_SECONDS}`);
      res.json(view);
    },
  };
}

export type StorefrontController = ReturnType<typeof createStorefrontController>;
