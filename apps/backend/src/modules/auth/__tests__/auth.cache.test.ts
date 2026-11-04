import { describe, expect, it, vi } from 'vitest';

import { InMemoryUserPermissionCache } from '../auth.cache.js';
import type { UserWithPermissions } from '../auth.repository.js';

function createMockUser(id = 'user-1', roleId = 'role-kitchen'): UserWithPermissions {
  return {
    id,
    email: `${id}@naticake.test`,
    name: 'Test Staff',
    isActive: true,
    role: { id: roleId, name: 'Kitchen', systemRole: null },
    permissions: ['orders:view', 'orders:advance_kitchen'],
  };
}

describe('InMemoryUserPermissionCache', () => {
  it('stores and retrieves cached user data within TTL', () => {
    const cache = new InMemoryUserPermissionCache(60);
    const user = createMockUser();

    cache.set(user.id, user);
    expect(cache.get(user.id)).toEqual(user);
    expect(cache.size()).toBe(1);
  });

  it('expires cached data after TTL', () => {
    const cache = new InMemoryUserPermissionCache(1); // 1 second
    const user = createMockUser();

    cache.set(user.id, user);

    // Fast-forward time past TTL
    vi.setSystemTime(Date.now() + 2_000);

    expect(cache.get(user.id)).toBeNull();
    expect(cache.size()).toBe(0);

    vi.useRealTimers();
  });

  it('invalidates a specific user immediately', () => {
    const cache = new InMemoryUserPermissionCache(60);
    const user1 = createMockUser('user-1');
    const user2 = createMockUser('user-2');

    cache.set(user1.id, user1);
    cache.set(user2.id, user2);
    expect(cache.size()).toBe(2);

    cache.invalidate('user-1');
    expect(cache.get('user-1')).toBeNull();
    expect(cache.get('user-2')).toEqual(user2);
    expect(cache.size()).toBe(1);
  });

  it('invalidates all users belonging to a specific role', () => {
    const cache = new InMemoryUserPermissionCache(60);
    const kitchenUser1 = createMockUser('user-1', 'role-kitchen');
    const kitchenUser2 = createMockUser('user-2', 'role-kitchen');
    const cashierUser = createMockUser('user-3', 'role-cashier');

    cache.set(kitchenUser1.id, kitchenUser1);
    cache.set(kitchenUser2.id, kitchenUser2);
    cache.set(cashierUser.id, cashierUser);
    expect(cache.size()).toBe(3);

    cache.invalidateRole('role-kitchen');

    expect(cache.get('user-1')).toBeNull();
    expect(cache.get('user-2')).toBeNull();
    expect(cache.get('user-3')).toEqual(cashierUser);
    expect(cache.size()).toBe(1);
  });

  it('clears all cached entries', () => {
    const cache = new InMemoryUserPermissionCache(60);
    cache.set('u1', createMockUser('u1'));
    cache.set('u2', createMockUser('u2'));

    expect(cache.size()).toBe(2);
    cache.clear();
    expect(cache.size()).toBe(0);
    expect(cache.get('u1')).toBeNull();
  });
});
