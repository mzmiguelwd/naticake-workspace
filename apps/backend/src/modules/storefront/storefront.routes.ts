import { Router } from 'express';

import { createRequestRateLimiter } from '../../shared/http/rate-limit.js';
import { STOREFRONT_PATHS, STOREFRONT_RATE_LIMIT } from './storefront.constants.js';
import type { StorefrontController } from './storefront.controller.js';

/** Public on purpose: anyone can read the menu. Only GET, only public fields. */
export function createStorefrontRouter(controller: StorefrontController): Router {
  const router = Router();
  router.get(
    STOREFRONT_PATHS.view,
    createRequestRateLimiter(STOREFRONT_RATE_LIMIT),
    controller.view,
  );
  return router;
}
