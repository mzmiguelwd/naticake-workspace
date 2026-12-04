import { randomBytes, randomUUID } from 'node:crypto';

import type { Response } from 'express';

import {
  KDS_HEARTBEAT_INTERVAL_MS,
  KDS_MAX_CONNECTIONS,
  KDS_TICKET_TTL_MS,
} from './kds.constants.js';
import { kdsErrors } from './kds.errors.js';
import type { KdsTicketPayload } from './kds.types.js';

interface KdsSubscriber {
  id: string;
  isTest: boolean;
  canViewFinancials: boolean;
  res: Response;
  heartbeatTimer: NodeJS.Timeout;
}

export interface KdsHubOptions {
  ticketTtlMs?: number;
  heartbeatIntervalMs?: number;
  maxConnections?: number;
  now?: () => number;
}

export class KdsStreamHub {
  private readonly tickets = new Map<string, KdsTicketPayload>();
  private readonly subscribers = new Map<string, KdsSubscriber>();
  private readonly ticketTtlMs: number;
  private readonly heartbeatIntervalMs: number;
  private readonly maxConnections: number;
  private readonly now: () => number;

  constructor(options: KdsHubOptions = {}) {
    this.ticketTtlMs = options.ticketTtlMs ?? KDS_TICKET_TTL_MS;
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? KDS_HEARTBEAT_INTERVAL_MS;
    this.maxConnections = options.maxConnections ?? KDS_MAX_CONNECTIONS;
    this.now = options.now ?? (() => Date.now());
  }

  issueTicket(input: Omit<KdsTicketPayload, 'expiresAt'>): string {
    this.pruneExpiredTickets();
    const ticket = randomBytes(32).toString('base64url');
    this.tickets.set(ticket, {
      ...input,
      expiresAt: this.now() + this.ticketTtlMs,
    });
    return ticket;
  }

  consumeTicket(ticket: string): KdsTicketPayload | null {
    const payload = this.tickets.get(ticket);
    if (!payload) return null;

    // Single-use: delete immediately even if expired.
    this.tickets.delete(ticket);

    if (payload.expiresAt <= this.now()) return null;
    return payload;
  }

  subscribe(res: Response, payload: KdsTicketPayload): string {
    if (this.subscribers.size >= this.maxConnections) {
      throw kdsErrors.maxConnectionsReached();
    }

    const id = randomUUID();

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    res.write(': connected\n\n');

    const heartbeatTimer = setInterval(() => {
      if (res.writableEnded) {
        this.unsubscribe(id);
        return;
      }
      try {
        res.write(': heartbeat\n\n');
      } catch {
        this.unsubscribe(id);
      }
    }, this.heartbeatIntervalMs);
    heartbeatTimer.unref();

    this.subscribers.set(id, {
      id,
      isTest: payload.isTest,
      canViewFinancials: payload.canViewFinancials,
      res,
      heartbeatTimer,
    });

    return id;
  }

  unsubscribe(subscriberId: string): void {
    const sub = this.subscribers.get(subscriberId);
    if (!sub) return;

    clearInterval(sub.heartbeatTimer);
    this.subscribers.delete(subscriberId);
  }

  broadcast(isTest: boolean, eventName: string, data: unknown): void {
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;

    for (const sub of this.subscribers.values()) {
      if (sub.isTest !== isTest) continue;
      if (sub.res.writableEnded) {
        this.unsubscribe(sub.id);
        continue;
      }
      try {
        sub.res.write(frame);
      } catch {
        this.unsubscribe(sub.id);
      }
    }
  }

  closeAll(): void {
    for (const sub of this.subscribers.values()) {
      clearInterval(sub.heartbeatTimer);
      if (!sub.res.writableEnded) {
        sub.res.end();
      }
    }
    this.subscribers.clear();
    this.tickets.clear();
  }

  getConnectionCount(): number {
    return this.subscribers.size;
  }

  private pruneExpiredTickets(): void {
    const current = this.now();
    for (const [token, payload] of this.tickets.entries()) {
      if (payload.expiresAt <= current) {
        this.tickets.delete(token);
      }
    }
  }
}

export const kdsStreamHub = new KdsStreamHub();
