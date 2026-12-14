import type { Router } from 'express';

import { getMenu } from '../catalog/index.js';
import { listActiveCombos } from '../combos/index.js';
import { settingsService } from '../settings/index.js';
import { createStorefrontController } from './storefront.controller.js';
import { createStorefrontRouter } from './storefront.routes.js';
import { createStorefrontService, type StorefrontDependencies } from './storefront.service.js';

/** Wires the public storefront. Tests inject the dependencies instead of the database. */
export function createStorefrontModule(
  deps: StorefrontDependencies = {
    getMenu,
    getActiveCombos: listActiveCombos,
    getSchedule: () => settingsService.getSchedule(),
    getFortuneNotes: async () => (await settingsService.getSettings()).fortuneNotes,
  },
): Router {
  return createStorefrontRouter(createStorefrontController(createStorefrontService(deps)));
}
