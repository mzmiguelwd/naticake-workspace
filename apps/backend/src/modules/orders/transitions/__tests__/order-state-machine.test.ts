import { describe, expect, it } from 'vitest';

import { PERMISSIONS } from '../../../../shared/permissions/permissions.js';
import { resolveTransition } from '../order-state-machine.js';
import type { OrderTransitionActor } from '../order-transitions.types.js';

const userWith = (...allowed: string[]): OrderTransitionActor => ({
  type: 'user',
  userId: 'user-1',
  can: (permission) => allowed.includes(permission),
});

describe('resolveTransition', () => {
  it('resolves valid forward transitions and returns the timestamp field', () => {
    const rule = resolveTransition(
      'PENDING',
      'IN_PREPARATION',
      userWith(PERMISSIONS.ordersAdvanceKitchen),
    );

    expect(rule).toMatchObject({
      from: 'PENDING',
      to: 'IN_PREPARATION',
      timestampField: 'preparationStartedAt',
    });
  });

  it('allows kitchen rollbacks without a timestamp field', () => {
    const rule = resolveTransition(
      'READY',
      'IN_PREPARATION',
      userWith(PERMISSIONS.ordersAdvanceKitchen),
    );

    expect(rule).toMatchObject({ from: 'READY', to: 'IN_PREPARATION' });
    expect(rule.timestampField).toBeUndefined();
  });

  it('allows cancelling a delivered order with permission and a valid reason', () => {
    const rule = resolveTransition(
      'DELIVERED',
      'CANCELLED',
      userWith(PERMISSIONS.ordersCancel),
      'Cliente devolvió el pedido',
    );

    expect(rule).toMatchObject({
      from: 'DELIVERED',
      to: 'CANCELLED',
      timestampField: 'cancelledAt',
    });
  });

  it('rejects invalid transitions from delivered or cancelled statuses with 422 INVALID_TRANSITION', () => {
    expect(() =>
      resolveTransition('DELIVERED', 'READY', userWith(PERMISSIONS.ordersAdvanceKitchen)),
    ).toThrowError(expect.objectContaining({ status: 422, code: 'INVALID_TRANSITION' }));

    expect(() =>
      resolveTransition('CANCELLED', 'PENDING', userWith(PERMISSIONS.ordersAdvanceKitchen)),
    ).toThrowError(expect.objectContaining({ status: 422, code: 'INVALID_TRANSITION' }));
  });

  it('rejects unauthorized users with 403', () => {
    expect(() =>
      resolveTransition('READY', 'DELIVERED', userWith(PERMISSIONS.ordersAdvanceKitchen)),
    ).toThrowError(expect.objectContaining({ status: 403 }));
  });

  it('enforces declared allowedTransitions for system actors', () => {
    const systemActor: OrderTransitionActor = {
      type: 'system',
      allowedTransitions: [{ from: 'PENDING', to: 'IN_PREPARATION' }],
    };

    expect(resolveTransition('PENDING', 'IN_PREPARATION', systemActor)).toMatchObject({
      to: 'IN_PREPARATION',
    });

    expect(() => resolveTransition('PENDING', 'READY', systemActor)).toThrowError(
      expect.objectContaining({ status: 403, code: 'SYSTEM_TRANSITION_NOT_ALLOWED' }),
    );
  });

  it('requires a cancellation reason between 5 and 200 characters', () => {
    const actor = userWith(PERMISSIONS.ordersCancel);

    expect(() => resolveTransition('PENDING', 'CANCELLED', actor, '   ')).toThrowError(
      expect.objectContaining({ status: 422, code: 'INVALID_CANCELLATION_REASON' }),
    );

    expect(() => resolveTransition('PENDING', 'CANCELLED', actor, 'abc')).toThrowError(
      expect.objectContaining({ status: 422, code: 'INVALID_CANCELLATION_REASON' }),
    );

    expect(() => resolveTransition('PENDING', 'CANCELLED', actor, 'a'.repeat(201))).toThrowError(
      expect.objectContaining({ status: 422, code: 'INVALID_CANCELLATION_REASON' }),
    );

    expect(
      resolveTransition('PENDING', 'CANCELLED', actor, 'Cliente canceló el pedido'),
    ).toMatchObject({ to: 'CANCELLED', timestampField: 'cancelledAt' });
  });
});
