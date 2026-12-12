import { Clock, History, User } from 'lucide-react';

import { formatDateTime } from '../../../../utils/date';
import {
  AUDIT_ACTION_LABELS,
  ORDER_DETAIL_MESSAGES as M,
  ORDER_STATUS_LABELS,
} from '../../orders.constants';
import type { OrderAuditLog, OrderStatusChange } from '../../orders.types';
import { buildTimeline, summarizeAuditChanges } from './order-detail.utils';

interface OrderDetailTimelineProps {
  statusHistory: OrderStatusChange[];
  auditLogs: OrderAuditLog[];
}

/** Status changes and edits of an order, oldest first; the latest is highlighted. */
export function OrderDetailTimeline({
  statusHistory,
  auditLogs,
}: Readonly<OrderDetailTimelineProps>) {
  const timeline = buildTimeline(statusHistory, auditLogs);

  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-on-surface">
        <History className="h-4 w-4 text-primary" aria-hidden="true" /> {M.history}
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
              <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {formatDateTime(entry.createdAt)}
              </p>
              {/* Who did it, on its own line so a long name never breaks the date. */}
              {changedBy && (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-on-surface-variant">
                  <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{changedBy.name}</span>
                </p>
              )}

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
