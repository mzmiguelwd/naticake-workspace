import { describe, expect, it } from 'vitest';

import { getLandingRoute, visibleNavigation } from '../navigation';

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

  it('adds the shared Chats view next to Caja or Cocina when the role may read chats', () => {
    const cashier = {
      user: user('Cashier'),
      permissions: ['orders:view', 'orders:create', 'chats:view', 'chats:handoff'],
    };
    const kitchen = {
      user: user('Kitchen'),
      permissions: ['orders:view', 'kds:view', 'chats:view', 'chats:handoff'],
    };
    expect(labels(visibleNavigation(cashier, 'bottom'))).toEqual(['Caja', 'Chats']);
    expect(labels(visibleNavigation(kitchen, 'bottom'))).toEqual(['Cocina', 'Chats']);
  });

  it('shows Admin everything without any permission rows', () => {
    const state = { user: user('Admin', 'ADMIN'), permissions: [] };
    expect(labels(visibleNavigation(state, 'bottom'))).toEqual(['Caja', 'Cocina', 'Chats']);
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

describe('getLandingRoute', () => {
  const state = (
    name: string,
    permissions: string[],
    systemRole: 'ADMIN' | 'DEV' | null = null,
  ) => ({ user: user(name, systemRole), permissions, permissionsError: null });

  it('sends Admin to Caja and Dev to its panel', () => {
    expect(getLandingRoute(state('Admin', [], 'ADMIN'))).toBe('/pos');
    expect(getLandingRoute(state('Dev', ['orders:create', 'dev:access'], 'DEV'))).toBe('/dev');
  });

  it('sends the default roles to their screen', () => {
    expect(getLandingRoute(state('Cashier', ['orders:create', 'kds:view']))).toBe('/pos');
    expect(getLandingRoute(state('Kitchen', ['kds:view', 'chats:view']))).toBe('/kitchen');
  });

  it('sends a role created by the Admin to the first screen it can open', () => {
    expect(getLandingRoute(state('Repartidor', ['chats:view']))).toBe('/chats');
    expect(getLandingRoute(state('Contador', ['reports:view']))).toBe('/metrics');
  });

  it('falls back to the profile when the role opens no screen', () => {
    expect(getLandingRoute(state('Invitado', []))).toBe('/profile');
  });

  it('keeps Caja when the permissions could not be loaded, so the retry is shown', () => {
    const failed = { ...state('Cashier', []), permissionsError: new Error('offline') };
    expect(getLandingRoute(failed)).toBe('/pos');
  });
});
