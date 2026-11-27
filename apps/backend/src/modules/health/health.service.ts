import { DB_TIMEOUT_MS, HEALTH_ERROR_MESSAGES, HEALTH_STATUS } from './health.constants.js';
import type { DatabaseCheck, HealthService } from './health.types.js';

// The query itself is not cancelled when the timeout wins; it just stops being awaited.
async function withTimeout(promise: Promise<void>, ms: number): Promise<void> {
  // Prevent an unhandled rejection if the underlying query fails after the timeout wins.
  promise.catch(() => undefined);

  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(HEALTH_ERROR_MESSAGES.databaseTimeout)), ms);
  });
  try {
    await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** The database check is injected, so the service never imports Prisma. */
export function createHealthService(checkDatabase: DatabaseCheck): HealthService {
  return {
    async check() {
      try {
        await withTimeout(checkDatabase(), DB_TIMEOUT_MS);
        return { status: HEALTH_STATUS.ok };
      } catch (cause) {
        return { status: HEALTH_STATUS.degraded, cause };
      }
    },
  };
}
