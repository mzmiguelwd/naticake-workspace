export const HEALTH_STATUS = { ok: 'ok', degraded: 'degraded' } as const;

/** Upper bound for the database check, so /health always answers quickly. */
export const DB_TIMEOUT_MS = 3_000;

export const HEALTH_LOG_MESSAGES = {
  databaseDown: 'Health check: database is not responding',
} as const;

export const HEALTH_ERROR_MESSAGES = {
  databaseTimeout: 'Database query timed out',
} as const;
