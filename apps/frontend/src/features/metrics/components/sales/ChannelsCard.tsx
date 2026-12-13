import { CalendarDays, MessageCircle, Store } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EVENTS_PATH } from '../../../events/events.constants';
import { METRICS_MESSAGES } from '../../metrics.constants';
import type { ChannelSalesMetric } from '../../metrics.types';
import { formatCop, salesChannelKey, salesChannelKind } from '../../metrics.utils';
import { MetricSection } from './MetricSection';

const M = METRICS_MESSAGES.channels;

/** Sales of the store counter, of WhatsApp and of each event, with what is still owed. */
export function ChannelsCard({ rows }: Readonly<{ rows: ChannelSalesMetric[] }>) {
  return (
    <MetricSection title={M.title} icon={CalendarDays} isEmpty={rows.length === 0} empty={M.empty}>
      <ul className="divide-y divide-surface-variant/15">
        {rows.map((row) => {
          const pending = Number(row.pendingBalance) || 0;
          const kind = salesChannelKind(row);
          return (
            <li
              key={salesChannelKey(row)}
              className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 text-sm font-bold text-on-surface">
                  {kind === 'event' && row.eventId ? (
                    <Link
                      to={`${EVENTS_PATH}/${row.eventId}`}
                      className="inline-flex max-w-full items-center gap-1.5 text-primary hover:underline"
                    >
                      <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{row.eventName ?? M.event}</span>
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      {kind === 'whatsapp' ? (
                        <MessageCircle
                          className="h-3.5 w-3.5 shrink-0 text-on-surface-variant"
                          aria-hidden="true"
                        />
                      ) : (
                        <Store
                          className="h-3.5 w-3.5 shrink-0 text-on-surface-variant"
                          aria-hidden="true"
                        />
                      )}
                      <span>{kind === 'whatsapp' ? M.whatsapp : M.store}</span>
                    </span>
                  )}
                </div>
                <span className="shrink-0 rounded-full bg-surface-variant/20 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-on-surface-variant">
                  {METRICS_MESSAGES.orders(row.ordersCount)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs tabular-nums">
                <span className="text-on-surface-variant">
                  {M.sold}{' '}
                  <strong className="font-bold text-on-surface">
                    {formatCop(row.totalRevenue)}
                  </strong>
                </span>
                <span
                  className={pending > 0 ? 'font-semibold text-primary' : 'text-on-surface-variant'}
                >
                  {M.pending} <strong>{formatCop(pending)}</strong>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </MetricSection>
  );
}
