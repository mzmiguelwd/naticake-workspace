import { describe, expect, it } from 'vitest';

import { visibleNavigation } from './navigation';

const base = { id: 'u', email: 'u@naticake.test', name: 'U' };
const user = (name: string, systemRole: 'ADMIN' | 'DEV' | null = null) => ({
  ...base,
  role: { id: 'r', name, systemRole },
});
const labels = (items: { label: string }[]) => items.map((item) => item.label);

describe('visibleNavigation', () => {
  it('shows Cocina only the KDS', () => {
    const state = {
      user: user('Kitchen'),
      permissions: ['orders:view', 'orders:advance_kitchen'],
    };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Cocina']);
    expect(visibleNavigation(state, 'drawer')).toEqual([]);
  });

  it('shows the Cajero the till but not the KDS, metrics or catalog', () => {
    const state = {
      user: user('Cashier'),
      permissions: ['orders:view', 'orders:create', 'payments:confirm'],
    };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Caja']);
    expect(visibleNavigation(state, 'drawer')).toEqual([]);
  });

  it('shows Admin everything without any permission rows', () => {
    const state = { user: user('Admin', 'ADMIN'), permissions: [] };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Caja', 'Cocina', 'Métricas']);
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual([
      'Catálogo de Productos',
      'Usuarios',
      'Sandbox',
    ]);
  });

  it('shows Dev only the sandbox', () => {
    const state = { user: user('Dev', 'DEV'), permissions: ['sandbox:access'] };
    expect(visibleNavigation(state, 'bottom')).toEqual([]);
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual(['Sandbox']);
  });

  it('shows nothing without a user', () => {
    expect(visibleNavigation({ user: null, permissions: ['orders:create'] }, 'bottom')).toEqual([]);
  });
});
