import type { OrderStatus } from '../../generated/prisma/client.js';

export const KDS_ACTIVE_STATUSES: readonly OrderStatus[] = ['PENDING', 'IN_PREPARATION'];

export const KDS_TICKET_TTL_MS = 30_000;
export const KDS_TICKET_TTL_SECONDS = 30;
export const KDS_HEARTBEAT_INTERVAL_MS = 25_000;
export const KDS_MAX_CONNECTIONS = 50;

export const KDS_SSE_EVENTS = {
  statusChanged: 'order.status_changed',
  removed: 'order.removed',
} as const;
