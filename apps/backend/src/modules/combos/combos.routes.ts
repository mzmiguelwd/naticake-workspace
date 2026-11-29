import { type RequestHandler, Router } from 'express';

import { COMBOS_PATHS } from './combos.constants.js';
import type { CombosController } from './combos.controller.js';

export interface CombosRouteGuards {
  authenticate: RequestHandler;
  /** Listing and reading combos requires `combos:view`. */
  requireView: RequestHandler;
  /** Creating, updating and deleting combos requires `combos:manage`. */
  requireManage: RequestHandler;
}

export function createCombosRouter(
  controller: CombosController,
  { authenticate, requireView, requireManage }: CombosRouteGuards,
): Router {
  const router = Router();

  router.use(authenticate);

  router.get(COMBOS_PATHS.list, requireView, controller.list);
  router.get(COMBOS_PATHS.detail, requireView, controller.detail);
  router.post(COMBOS_PATHS.create, requireManage, controller.create);
  router.patch(COMBOS_PATHS.update, requireManage, controller.update);
  router.delete(COMBOS_PATHS.remove, requireManage, controller.remove);

  return router;
}
