import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MILLISECONDS_PER_SECOND } from '../../../shared/time/time.constants.js';
import { InMemoryUserPermissionCache } from '../auth.cache.js';
import type { UserWithPermissions } from '../auth.types.js';

const TTL_SECONDS = 60;

function createMockUser(id = 'user-1', roleId = 'role-kitchen'): UserWithPermissions {
  return {
    id,
    username: id,
    email: `${id}@naticake.test`,
    name: 'Test Staff',
    isActive: true,
    role: { id: roleId, name: 'Kitchen', systemRole: null },
    permissions: ['orders:view', 'orders:advance_kitchen'],
  };
}

const advanceSeconds = (seconds: number) =>
  vi.advanceTimersByTime(seconds * MILLISECONDS_PER_SECOND);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('InMemoryUserPermissionCache', () => {
  it('stores and retrieves cached user data within the TTL', () => {
    const cache = new InMemoryUserPermissionCache(TTL_SECONDS);
    const user = createMockUser();

    cache.set(user.id, user);
    advanceSeconds(TTL_SECONDS - 1);

    expect(cache.get(user.id)).toEqual(user);
    expect(cache.size()).toBe(1);
  });

  it('expires the data once the TTL has passed', () => {
    const cache = new InMemoryUserPermissionCache(1);
    const user = createMockUser();

    cache.set(user.id, user);
    advanceSeconds(2);

    expect(cache.get(user.id)).toBeNull();
    expect(cache.size()).toBe(0);
  });

  it('uses a per-entry TTL when one is given', () => {
    const cache = new InMemoryUserPermissionCache(TTL_SECONDS);
    const user = createMockUser();

    cache.set(user.id, user, 1);
    advanceSeconds(2);

    expect(cache.get(user.id)).toBeNull();
  });

  it('purges expired entries when counting', () => {
    const cache = new InMemoryUserPermissionCache(1);
    cache.set('user-1', createMockUser('user-1'));
    advanceSeconds(2);
    cache.set('user-2', createMockUser('user-2'));

    expect(cache.size()).toBe(1);
    expect(cache.get('user-2')).not.toBeNull();
  });

  it('invalidates a specific user immediately', () => {
    const cache = new InMemoryUserPermissionCache(TTL_SECONDS);
    const user1 = createMockUser('user-1');
    const user2 = createMockUser('user-2');

    cache.set(user1.id, user1);
    cache.set(user2.id, user2);
    cache.invalidate('user-1');

    expect(cache.get('user-1')).toBeNull();
    expect(cache.get('user-2')).toEqual(user2);
    expect(cache.size()).toBe(1);
  });

  it('invalidates all users that belong to a role', () => {
    const cache = new InMemoryUserPermissionCache(TTL_SECONDS);
    const cashier = createMockUser('user-3', 'role-cashier');

    cache.set('user-1', createMockUser('user-1', 'role-kitchen'));
    cache.set('user-2', createMockUser('user-2', 'role-kitchen'));
    cache.set(cashier.id, cashier);

    cache.invalidateRole('role-kitchen');

    expect(cache.get('user-1')).toBeNull();
    expect(cache.get('user-2')).toBeNull();
    expect(cache.get(cashier.id)).toEqual(cashier);
    expect(cache.size()).toBe(1);
  });

  it('clears all cached entries', () => {
    const cache = new InMemoryUserPermissionCache(TTL_SECONDS);
    cache.set('u1', createMockUser('u1'));
    cache.set('u2', createMockUser('u2'));

    cache.clear();

    expect(cache.size()).toBe(0);
    expect(cache.get('u1')).toBeNull();
  });
});
