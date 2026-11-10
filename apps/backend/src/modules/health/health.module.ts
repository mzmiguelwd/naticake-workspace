import type { Router } from 'express';

import { createHealthController } from './health.controller.js';
import { pingDatabase } from './health.repository.js';
import { createHealthRouter } from './health.routes.js';
import { createHealthService } from './health.service.js';
import type { DatabaseCheck } from './health.types.js';

export interface HealthModuleOptions {
  /** Version of the running build, reported by GET /health. */
  version: string;
  /** Defaults to a real database ping; tests inject a fake. */
  checkDatabase?: DatabaseCheck;
}

/** Wires service → controller → routes and returns the router. */
export function createHealthModule({
  version,
  checkDatabase = pingDatabase,
}: HealthModuleOptions): Router {
  return createHealthRouter(createHealthController(createHealthService(checkDatabase), version));
}
