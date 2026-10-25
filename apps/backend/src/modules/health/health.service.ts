/** Function that resolves when the database answers and rejects otherwise. */
export type DatabaseCheck = () => Promise<void>;

export type HealthReport = { status: 'ok' } | { status: 'degraded'; cause: unknown };

export interface HealthService {
  check(): Promise<HealthReport>;
}

// Upper bound for the database check, so /health always answers quickly.
// The query itself is not cancelled when the timeout wins; it just stops being awaited.
const DB_TIMEOUT_MS = 3_000;

async function withTimeout(promise: Promise<void>, ms: number): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Database query timed out')), ms);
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
        return { status: 'ok' };
      } catch (cause) {
        return { status: 'degraded', cause };
      }
    },
  };
}
