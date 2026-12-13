import { CHUNK_RELOAD_COOLDOWN_MS } from './error.constants';

// Messages browsers use when a lazily loaded screen file is gone (a newer version was deployed
// while the app was open): Chrome, Safari and Firefox, plus Vite's preload error.
const CHUNK_LOAD_PATTERNS = [
  'failed to fetch dynamically imported module',
  'importing a module script failed',
  'error loading dynamically imported module',
  'unable to preload css',
];

/** True when the error comes from a screen file that no longer exists on the server. */
export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : undefined;
  if (!message) return false;
  const normalized = message.toLowerCase();
  return CHUNK_LOAD_PATTERNS.some((pattern) => normalized.includes(pattern));
}

/** Reload on its own only if it did not just do so (null: never reloaded). */
export function canAutoReload(lastReloadAt: number | null, now: number): boolean {
  return lastReloadAt === null || now - lastReloadAt > CHUNK_RELOAD_COOLDOWN_MS;
}
