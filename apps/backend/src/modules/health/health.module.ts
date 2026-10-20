import type { Router } from 'express';

import { createHealthController } from './health.controller.js';
import { createHealthRouter } from './health.routes.js';
import { createHealthService, type DatabaseCheck } from './health.service.js';

/** Wires repository → service → controller → routes and returns the router. */
export function createHealthModule(checkDatabase: DatabaseCheck, version: string): Router {
  return createHealthRouter(createHealthController(createHealthService(checkDatabase), version));
}
