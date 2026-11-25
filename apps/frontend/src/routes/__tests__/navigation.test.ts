import { describe, expect, it } from 'vitest';

import { visibleNavigation } from '../navigation';

const base = { id: 'u', email: 'u@naticake.test', name: 'U' };
const user = (name: string, systemRole: 'ADMIN' | 'DEV' | null = null) => ({
  ...base,
  role: { id: 'r', name, systemRole },
});
const labels = (items: { label: string }[]) => items.map((item) => item.label);

describe('visibleNavigation', () => {
  it('shows Cocina the KDS and read-only catalog', () => {
    const state = {
      user: user('Kitchen'),
      permissions: ['orders:view', 'orders:advance_kitchen'],
    };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Cocina']);
    // 'orders:view' otorga acceso a 'Pedidos' en el drawer
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual([
      'Catálogo de Productos',
      'Pedidos',
    ]);
  });

  it('shows the Cajero the till and read-only catalog', () => {
    const state = {
      user: user('Cashier'),
      permissions: ['orders:view', 'orders:create', 'payments:confirm'],
    };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Caja']);
    // 'orders:view' otorga acceso a 'Pedidos' en el drawer
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual([
      'Catálogo de Productos',
      'Pedidos',
    ]);
  });

  it('shows Admin everything without any permission rows', () => {
    const state = { user: user('Admin', 'ADMIN'), permissions: [] };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Caja', 'Cocina', 'Métricas']);
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual([
      'Catálogo de Productos',
      'Eventos y Ferias',
      'Equipo de Trabajo',
      'Clientes',
      'Pedidos',
      'Desarrollo',
    ]);
  });

  it('shows Dev the read-only catalog and development', () => {
    const state = { user: user('Dev', 'DEV'), permissions: ['dev:access'] };
    expect(visibleNavigation(state, 'bottom')).toEqual([]);
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual([
      'Catálogo de Productos',
      'Desarrollo',
    ]);
  });

  it('shows nothing without a user', () => {
    expect(visibleNavigation({ user: null, permissions: ['orders:create'] }, 'bottom')).toEqual([]);
  });
});
