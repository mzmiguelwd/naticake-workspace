import express from 'express';
import type { Express } from 'express';
import type { Logger } from 'pino';
import cors from 'cors';
import { errorHandler, notFoundHandler } from './shared/errors/error-handler.js';
import { requestContext } from './shared/http/request-context.js';
import { createHealthRouter, type DatabaseCheck } from './modules/health/health.routes.js';
import { env } from './config/index.js';

export interface AppDependencies {
  checkDatabase: DatabaseCheck;
  logger: Logger;
}

export function createApp(deps: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');

  // Primero el contexto: así hasta los errores de parseo del JSON llevan requestId.
  app.use(requestContext(deps.logger));
  app.use(express.json({ limit: '1mb' }));

  app.use(
    cors({
      origin: env.FRONTEND_URL.split(',').map((u) => u.trim()),
    }),
  );

  app.use('/health', createHealthRouter(deps.checkDatabase));

  // Siempre al final.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
