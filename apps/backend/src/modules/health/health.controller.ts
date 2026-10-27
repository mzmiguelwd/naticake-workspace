import type { Request, Response } from 'express';

import type { HealthService } from './health.service.js';

export function createHealthController(service: HealthService, version: string) {
  return {
    // Deliberate exception to the error envelope: deployment probes require status/version.
    /** GET /health: 200 when the database answers, 503 otherwise. Always reports the version. */
    async check(req: Request, res: Response): Promise<void> {
      const report = await service.check();

      if (report.status === 'ok') {
        res.status(200).json({ status: 'ok', version });
        return;
      }

      req.log.error({ err: report.cause }, 'Health check: database is not responding');
      res.status(503).json({ status: 'degraded', version });
    },
  };
}

export type HealthController = ReturnType<typeof createHealthController>;
