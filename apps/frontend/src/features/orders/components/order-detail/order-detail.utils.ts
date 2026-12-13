import { formatCurrency } from '../../../../utils/currency';
import { AUDIT_FIELD_LABELS, ORDER_DETAIL_MESSAGES } from '../../orders.constants';
import type { OrderAuditLog, OrderStatusChange } from '../../orders.types';

export type TimelineEntry =
  | { kind: 'status'; id: string; createdAt: string; data: OrderStatusChange }
  | { kind: 'audit'; id: string; createdAt: string; data: OrderAuditLog };

/** Status changes and edits in one list, oldest first. */
export function buildTimeline(
  statusHistory: OrderStatusChange[],
  auditLogs: OrderAuditLog[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    ...statusHistory.map((item) => ({
      kind: 'status' as const,
      id: `status-${item.id}`,
      createdAt: item.createdAt,
      data: item,
    })),
    ...auditLogs.map((item) => ({
      kind: 'audit' as const,
      id: `audit-${item.id}`,
      createdAt: item.createdAt,
      data: item,
    })),
  ];

  return entries.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

const MONEY_FIELDS = new Set(['total', 'deliveryFee']);

/** One short line per changed field; money fields show the old and new amounts. */
export function summarizeAuditChanges(
  changes: Record<string, { from: unknown; to: unknown }>,
): string[] {
  return Object.entries(changes).map(([key, diff]) => {
    const label = AUDIT_FIELD_LABELS[key] ?? key;

    if (MONEY_FIELDS.has(key) && typeof diff.to === 'number') {
      const fromText = typeof diff.from === 'number' ? formatCurrency(diff.from) : '—';
      return `${label}: ${fromText} → ${formatCurrency(diff.to)}`;
    }

    return ORDER_DETAIL_MESSAGES.fieldUpdated(label);
  });
}
