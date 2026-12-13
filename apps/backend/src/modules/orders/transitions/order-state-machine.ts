import type { OrderStatus } from '../../../generated/prisma/client.js';
import { PERMISSIONS } from '../../../shared/permissions/permissions.js';
import { CANCEL_REASON_MAX_LENGTH, CANCEL_REASON_MIN_LENGTH } from '../orders.constants.js';
import { ordersErrors } from '../orders.errors.js';
import type { OrderTransitionActor, TransitionRule } from './order-transitions.types.js';

const CANCELLABLE_FROM = [
  'PENDING',
  'IN_PREPARATION',
  'READY',
  'DELIVERED',
] as const satisfies readonly OrderStatus[];

/** Operational transitions only. Payment state lives in Order.paymentStatus. */
const TRANSITIONS: readonly TransitionRule[] = [
  // Forward transitions (standard and fast-track)
  {
    from: 'PENDING',
    to: 'IN_PREPARATION',
    permission: PERMISSIONS.ordersAdvanceKitchen,
    timestampField: 'preparationStartedAt',
  },
  {
    from: 'PENDING',
    to: 'READY',
    permission: PERMISSIONS.ordersAdvanceKitchen,
    timestampField: 'readyAt',
  },
  {
    from: 'PENDING',
    to: 'DELIVERED',
    permission: PERMISSIONS.ordersDeliver,
    timestampField: 'deliveredAt',
  },
  {
    from: 'IN_PREPARATION',
    to: 'READY',
    permission: PERMISSIONS.ordersAdvanceKitchen,
    timestampField: 'readyAt',
  },
  {
    from: 'IN_PREPARATION',
    to: 'DELIVERED',
    permission: PERMISSIONS.ordersDeliver,
    timestampField: 'deliveredAt',
  },
  {
    from: 'READY',
    to: 'DELIVERED',
    permission: PERMISSIONS.ordersDeliver,
    timestampField: 'deliveredAt',
  },

  // Kitchen rollbacks
  {
    from: 'IN_PREPARATION',
    to: 'PENDING',
    permission: PERMISSIONS.ordersAdvanceKitchen,
  },
  {
    from: 'READY',
    to: 'IN_PREPARATION',
    permission: PERMISSIONS.ordersAdvanceKitchen,
  },

  // Cancellations
  ...CANCELLABLE_FROM.map((from): TransitionRule => ({
    from,
    to: 'CANCELLED',
    permission: PERMISSIONS.ordersCancel,
    timestampField: 'cancelledAt',
  })),
];

function assertAuthorized(rule: TransitionRule, actor: OrderTransitionActor): void {
  if (actor.type === 'system') {
    const isDeclared = actor.allowedTransitions.some(
      ({ from, to }) => from === rule.from && to === rule.to,
    );
    if (!isDeclared) throw ordersErrors.systemTransitionNotAllowed();

    return;
  }

  if (!actor.can(rule.permission)) throw ordersErrors.forbidden();
}

function assertValidReason(to: OrderStatus, reason: string | undefined): void {
  if (to !== 'CANCELLED') return;

  const length = reason?.trim().length ?? 0;
  if (length < CANCEL_REASON_MIN_LENGTH || length > CANCEL_REASON_MAX_LENGTH) {
    throw ordersErrors.invalidCancellationReason();
  }
}

/**
 * Decides whether `actor` may move an order from `from` to `to`, and returns the rule.
 * Checks in this order: transition exists (422), actor allowed (403), reason valid (422).
 */
export function resolveTransition(
  from: OrderStatus,
  to: OrderStatus,
  actor: OrderTransitionActor,
  reason?: string,
): TransitionRule {
  const rule = TRANSITIONS.find((candidate) => candidate.from === from && candidate.to === to);
  if (!rule) throw ordersErrors.invalidTransition();

  assertAuthorized(rule, actor);
  assertValidReason(to, reason);

  return rule;
}
