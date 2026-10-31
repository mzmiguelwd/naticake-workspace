import type { UserWithPermissions } from './auth.repository.js';

export type CachedUserPermissions = UserWithPermissions;

interface CacheEntry {
  data: CachedUserPermissions;
  expiresAt: number;
}

export interface UserPermissionCache {
  get(userId: string): CachedUserPermissions | null;
  set(userId: string, data: CachedUserPermissions, ttlSeconds?: number): void;
  invalidate(userId: string): void;
  invalidateRole(roleId: string): void;
  clear(): void;
  size(): number;
}

/**
 * In-memory per-process cache for authenticated user permissions and roles.
 * Default TTL: 60 seconds.
 */
export class InMemoryUserPermissionCache implements UserPermissionCache {
  private readonly store = new Map<string, CacheEntry>();
  private readonly defaultTtlMs: number;

  constructor(defaultTtlSeconds = 60) {
    this.defaultTtlMs = defaultTtlSeconds * 1_000;
  }

  get(userId: string): CachedUserPermissions | null {
    const entry = this.store.get(userId);
    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(userId);
      return null;
    }

    return entry.data;
  }

  set(userId: string, data: CachedUserPermissions, ttlSeconds?: number): void {
    const ttlMs = ttlSeconds !== undefined ? ttlSeconds * 1_000 : this.defaultTtlMs;
    this.store.set(userId, {
      data,
      expiresAt: Date.now() + ttlMs,
    });
  }

  invalidate(userId: string): void {
    this.store.delete(userId);
  }

  invalidateRole(roleId: string): void {
    for (const [userId, entry] of this.store.entries()) {
      if (entry.data.role.id === roleId) {
        this.store.delete(userId);
      }
    }
  }

  clear(): void {
    this.store.clear();
  }

  size(): number {
    const now = Date.now();
    for (const [userId, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(userId);
      }
    }
    return this.store.size;
  }
}

/** Default singleton instance used by the application */
export const userPermissionCache = new InMemoryUserPermissionCache(60);

/**
 * Invalidates the cached permissions and role for a specific user immediately.
 */
export function invalidateUserCache(userId: string): void {
  userPermissionCache.invalidate(userId);
}

/**
 * Invalidates cached permissions for all users assigned to a specific role.
 */
export function invalidateRoleCache(roleId: string): void {
  userPermissionCache.invalidateRole(roleId);
}

/**
 * Clears the entire user permissions cache (useful for tests or full syncs).
 */
export function clearUserCache(): void {
  userPermissionCache.clear();
}
