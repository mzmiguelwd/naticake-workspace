import type { Router } from 'express';

import { kdsStreamHub } from './kds.hub.js';
import { createKdsRouter } from './kds.routes.js';
import { KdsService, type KdsServiceDeps } from './kds.service.js';

export interface KdsModuleOptions extends KdsServiceDeps {
  bindEvents?: boolean;
}

export function createKdsModule(options: KdsModuleOptions = {}): Router {
  const hub = options.hub ?? kdsStreamHub;
  const service = new KdsService({ ...options, hub });

  if (options.bindEvents !== false) {
    service.bindOrderEvents();
  }

  return createKdsRouter(service, hub);
}

export { KdsStreamHub, kdsStreamHub } from './kds.hub.js';
