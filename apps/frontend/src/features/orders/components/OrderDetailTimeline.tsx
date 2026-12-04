import { Clock, History } from 'lucide-react';

import { formatCurrency } from '../../../utils/currency';
import { formatDateTime } from '../../../utils/date';
import { ORDER_STATUS_LABELS } from '../orders.constants';
import type { OrderAuditAction, OrderAuditLog, OrderStatusChange } from '../orders.types';

const AUDIT_ACTION_LABELS: Record<OrderAuditAction, string> = {
  DETAILS_UPDATED: 'Datos del pedido editados',
  ITEMS_UPDATED: 'Productos o tarifa modificados',
  PAYMENT_VOIDED: 'Pago reversado',
};

const AUDIT_FIELD_LABELS: Record<string, string> = {
  customerPhone: 'Teléfono',
  deliveryMethod: 'Modalidad',
  deliveryAddress: 'Dirección',
  deliveryNotes: 'Notas',
  deliveryFee: 'Domicilio',
  scheduledFor: 'Fecha programada',
  eventId: 'Evento',
  items: 'Productos',
  total: 'Total',
};

type TimelineEntry =
  | { kind: 'status'; id: string; createdAt: string; data: OrderStatusChange }
  | { kind: 'audit'; id: string; createdAt: string; data: OrderAuditLog };

function buildTimeline(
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

  return entries.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

function summarizeAuditChanges(changes: Record<string, { from: unknown; to: unknown }>): string[] {
  return Object.entries(changes).map(([key, diff]) => {
    const label = AUDIT_FIELD_LABELS[key] ?? key;

    if ((key === 'total' || key === 'deliveryFee') && typeof diff.to === 'number') {
      const fromText = typeof diff.from === 'number' ? formatCurrency(diff.from) : '—';
      return `${label}: ${fromText} → ${formatCurrency(diff.to)}`;
    }

    return `${label} actualizado`;
  });
}

interface OrderDetailTimelineProps {
  statusHistory: OrderStatusChange[];
  auditLogs: OrderAuditLog[];
}

export function OrderDetailTimeline({
  statusHistory,
  auditLogs,
}: Readonly<OrderDetailTimelineProps>) {
  const timeline = buildTimeline(statusHistory, auditLogs);

  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-on-surface">
        <History className="h-4 w-4 text-primary" aria-hidden="true" /> Historial de cambios
      </h3>
      <div className="relative ml-2.5 flex flex-col gap-4 border-l-2 border-surface-variant/30 pb-1 pl-4 text-sm">
        {timeline.map((entry, index) => {
          const isLatest = index === timeline.length - 1;
          const entryTitle =
            entry.kind === 'status'
              ? ORDER_STATUS_LABELS[entry.data.toStatus]
              : AUDIT_ACTION_LABELS[entry.data.action];
          const { changedBy, reason } = entry.data;
          const auditDetails =
            entry.kind === 'audit' ? summarizeAuditChanges(entry.data.changes) : [];

          return (
            <div key={entry.id} className="relative">
              <div
                className={`absolute -left-5.75 top-1 h-3 w-3 rounded-full ring-4 ring-surface ${
                  isLatest ? 'bg-primary' : 'bg-surface-variant/50'
                }`}
              />

              <p className="font-bold text-on-surface">{entryTitle}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{formatDateTime(entry.createdAt)}</span>
                {changedBy && <span>• {changedBy.name}</span>}
              </div>

              {auditDetails.length > 0 && (
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {auditDetails.map((detail) => (
                    <li
                      key={detail}
                      className="rounded-md bg-surface-variant/20 px-2 py-0.5 text-[11px] font-medium text-on-surface-variant"
                    >
                      {detail}
                    </li>
                  ))}
                </ul>
              )}

              {reason && (
                <p className="mt-2 rounded-lg border border-surface-variant/20 bg-surface-container-lowest p-2.5 text-xs italic text-on-surface-variant">
                  "{reason}"
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
