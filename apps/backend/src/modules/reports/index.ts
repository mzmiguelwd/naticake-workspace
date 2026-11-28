import type { Router } from 'express';

import { createReportsRouter } from './reports.routes.js';

export function createReportsModule(): Router {
  return createReportsRouter();
}
