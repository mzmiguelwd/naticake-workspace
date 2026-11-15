import { PERMISSION_CACHE_TTL_SECONDS } from './auth.constants.js';
import type { UserWithPermissions } from './auth.types.js';
import { MILLISECONDS_PER_SECOND } from '../../shared/time/time.constants.js';

export type CachedUserPermissions = UserWithPermissions;

type CacheEntry = {
  data: CachedUserPermissions;
  expiresAt: number;
};

export interface UserPermissionCache {
  get(userId: string): CachedUserPermissions | null;
  set(userId: string, data: CachedUserPermissions, ttlSeconds?: number): void;
  invalidate(userId: string): void;
  invalidateRole(roleId: string): void;
  clear(): void;
  size(): number;
}

/**
 * In-memory cache of authenticated users' roles and permissions.
 * It is per process: with several instances, an invalidation only reaches its own
 * instance, so a change can take up to the TTL to apply on the others.
 */
export class InMemoryUserPermissionCache implements UserPermissionCache {
  private readonly store = new Map<string, CacheEntry>();
  private readonly defaultTtlMs: number;

  constructor(defaultTtlSeconds = PERMISSION_CACHE_TTL_SECONDS) {
    this.defaultTtlMs = defaultTtlSeconds * MILLISECONDS_PER_SECOND;
  }

  get(userId: string): CachedUserPermissions | null {
    const entry = this.store.get(userId);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(userId);
      return null;
    }

    return entry.data;
  }

  set(userId: string, data: CachedUserPermissions, ttlSeconds?: number): void {
    const ttlMs =
      ttlSeconds === undefined ? this.defaultTtlMs : ttlSeconds * MILLISECONDS_PER_SECOND;

    this.store.set(userId, { data, expiresAt: Date.now() + ttlMs });
  }

  invalidate(userId: string): void {
    this.store.delete(userId);
  }

  invalidateRole(roleId: string): void {
    for (const [userId, entry] of this.store) {
      if (entry.data.role.id === roleId) this.store.delete(userId);
    }
  }

  clear(): void {
    this.store.clear();
  }

  /** Counts live entries. Side effect: it also purges the expired ones. */
  size(): number {
    const now = Date.now();

    for (const [userId, entry] of this.store) {
      if (now > entry.expiresAt) this.store.delete(userId);
    }

    return this.store.size;
  }
}

/** Default instance used by the application. */
export const userPermissionCache = new InMemoryUserPermissionCache();

/** Drops one user's cached role and permissions immediately. */
export function invalidateUserCache(userId: string): void {
  userPermissionCache.invalidate(userId);
}

/** Drops the cached permissions of every user that has the given role. */
export function invalidateRoleCache(roleId: string): void {
  userPermissionCache.invalidateRole(roleId);
}

/** Empties the whole cache (tests and full resyncs). */
export function clearUserCache(): void {
  userPermissionCache.clear();
}
