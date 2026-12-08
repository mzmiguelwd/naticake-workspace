import { describe, expect, it } from 'vitest';

import { visibleNavigation } from '../navigation';

const base = { id: 'u', username: 'staff', email: 'u@naticake.test', name: 'U' };
const user = (name: string, systemRole: 'ADMIN' | 'DEV' | null = null) => ({
  ...base,
  role: { id: 'r', name, systemRole },
});
const labels = (items: { label: string }[]) => items.map((item) => item.label);

describe('visibleNavigation', () => {
  it('shows Cocina only the KDS in bottom nav and no drawer modules', () => {
    const state = {
      user: user('Kitchen'),
      permissions: ['orders:view', 'kds:view', 'orders:advance_kitchen', 'orders:deliver'],
    };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Cocina']);
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual([]);
  });

  it('shows the Cajero only the till in bottom nav and no drawer modules', () => {
    const state = {
      user: user('Cashier'),
      // Caja may advance kitchen states from its own view without seeing Cocina.
      permissions: ['orders:view', 'orders:create', 'payments:confirm', 'orders:advance_kitchen'],
    };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Caja']);
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual([]);
  });

  it('shows Admin everything without any permission rows', () => {
    const state = { user: user('Admin', 'ADMIN'), permissions: [] };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Caja', 'Cocina']);
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual([
      'Métricas',
      'Pedidos',
      'Clientes',
      'Catálogo de productos',
      'Combos',
      'Eventos y ferias',
      'Configuración del negocio',
      'Equipo de trabajo',
      'Desarrollo',
    ]);
  });

  it('shows Dev only development when granted dev:access', () => {
    const state = { user: user('Dev', 'DEV'), permissions: ['dev:access'] };
    expect(visibleNavigation(state, 'bottom')).toEqual([]);
    expect(labels(visibleNavigation(state, 'drawer'))).toEqual(['Desarrollo']);
  });

  it('shows nothing without a user', () => {
    expect(visibleNavigation({ user: null, permissions: ['orders:create'] }, 'bottom')).toEqual([]);
  });
});
