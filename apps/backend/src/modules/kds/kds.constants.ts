import type { OrderStatus } from '../../generated/prisma/client.js';
import { MILLISECONDS_PER_SECOND } from '../../shared/time/time.constants.js';

/** READY stays on the screen until it is delivered, so Cocina can hand it over and notify. */
export const KDS_ACTIVE_STATUSES: readonly OrderStatus[] = ['PENDING', 'IN_PREPARATION', 'READY'];

export const KDS_TICKET_TTL_SECONDS = 30;
export const KDS_TICKET_TTL_MS = KDS_TICKET_TTL_SECONDS * MILLISECONDS_PER_SECOND;
export const KDS_HEARTBEAT_INTERVAL_MS = 25_000;
export const KDS_MAX_CONNECTIONS = 50;

export const KDS_PATHS = {
  queue: '/queue',
  streamTicket: '/stream-ticket',
  stream: '/stream',
} as const;

export const KDS_SSE_EVENTS = {
  statusChanged: 'order.status_changed',
  removed: 'order.removed',
} as const;
