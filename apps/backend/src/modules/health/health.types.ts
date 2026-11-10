import type { HEALTH_STATUS } from './health.constants.js';

/** Function that resolves when the database answers and rejects otherwise. */
export type DatabaseCheck = () => Promise<void>;

export type HealthReport =
  { status: typeof HEALTH_STATUS.ok } | { status: typeof HEALTH_STATUS.degraded; cause: unknown };

export interface HealthService {
  check(): Promise<HealthReport>;
}
