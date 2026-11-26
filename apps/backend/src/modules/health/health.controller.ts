import type { Request, Response } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { HEALTH_LOG_MESSAGES, HEALTH_STATUS } from './health.constants.js';
import type { HealthService } from './health.types.js';

export function createHealthController(service: HealthService, version: string) {
  return {
    // Deliberate exception to the error envelope: deployment probes require status/version.
    /** GET /health: 200 when the database answers, 503 otherwise. Always reports the version. */
    async check(req: Request, res: Response): Promise<void> {
      res.setHeader('Cache-Control', 'no-store');
      const report = await service.check();

      if (report.status === HEALTH_STATUS.ok) {
        res.status(HTTP_STATUS.ok).json({ status: HEALTH_STATUS.ok, version });
        return;
      }

      req.log.error({ err: report.cause }, HEALTH_LOG_MESSAGES.databaseDown);
      res.status(HTTP_STATUS.serviceUnavailable).json({ status: HEALTH_STATUS.degraded, version });
    },
  };
}

export type HealthController = ReturnType<typeof createHealthController>;
