import type { Logger } from 'pino';

import { getDataScope } from '../../shared/context/index.js';
import { logger as defaultLogger } from '../../shared/logger/index.js';
import { ORDER_EVENTS } from '../orders/orders.constants.js';
import {
  type OrderCreatedEvent,
  orderEvents,
  type OrderRemovedEvent,
  type OrderStatusChangedEvent,
} from '../orders/orders.events.js';
import { KDS_ACTIVE_STATUSES, KDS_SSE_EVENTS, KDS_TICKET_TTL_SECONDS } from './kds.constants.js';
import { kdsErrors } from './kds.errors.js';
import { type KdsStreamHub, kdsStreamHub } from './kds.hub.js';
import { type KdsRepository, kdsRepository } from './kds.repository.js';
import type { KdsQueueItem, KdsStreamTicketResponse, KdsTicketPayload } from './kds.types.js';

export interface KdsServiceDeps {
  repository?: Pick<KdsRepository, 'findActiveQueue' | 'findQueueItemById'>;
  hub?: KdsStreamHub;
  logger?: Logger;
}

export class KdsService {
  private readonly repository: Pick<KdsRepository, 'findActiveQueue' | 'findQueueItemById'>;
  private readonly hub: KdsStreamHub;
  private readonly logger: Logger;

  constructor(deps: KdsServiceDeps = {}) {
    this.repository = deps.repository ?? kdsRepository;
    this.hub = deps.hub ?? kdsStreamHub;
    this.logger = deps.logger ?? defaultLogger;
  }

  async getQueue(): Promise<KdsQueueItem[]> {
    return this.repository.findActiveQueue(getDataScope());
  }

  issueStreamTicket(userId: string, canViewFinancials: boolean): KdsStreamTicketResponse {
    const scope = getDataScope();
    const ticket = this.hub.issueTicket({
      userId,
      isTest: scope.isTest,
      canViewFinancials,
    });

    return { ticket, expiresInSeconds: KDS_TICKET_TTL_SECONDS };
  }

  consumeStreamTicket(ticket: string): KdsTicketPayload {
    const payload = this.hub.consumeTicket(ticket);
    if (!payload) throw kdsErrors.invalidStreamTicket();
    return payload;
  }

  async handleOrderCreated(event: OrderCreatedEvent): Promise<void> {
    if (!KDS_ACTIVE_STATUSES.includes(event.status)) return;

    try {
      const item = await this.repository.findQueueItemById(event.orderId, {
        isTest: event.isTest,
      });

      if (!item) return;
      this.hub.broadcast(event.isTest, KDS_SSE_EVENTS.statusChanged, item);
    } catch (error) {
      this.logger.error(
        { err: error, orderId: event.orderId },
        'Failed to broadcast new KDS order',
      );
    }
  }

  async handleOrderStatusChanged(event: OrderStatusChangedEvent): Promise<void> {
    try {
      const item = await this.repository.findQueueItemById(event.orderId, {
        isTest: event.isTest,
      });

      if (!item) return;
      this.hub.broadcast(event.isTest, KDS_SSE_EVENTS.statusChanged, item);
    } catch (error) {
      this.logger.error({ err: error, orderId: event.orderId }, 'Failed to broadcast KDS update');
    }
  }

  handleOrderRemoved(event: OrderRemovedEvent): void {
    this.hub.broadcast(event.isTest, KDS_SSE_EVENTS.removed, {
      id: event.orderId,
      orderNumber: event.orderNumber,
      status: event.status,
    });
  }

  /** Subscribes to post-commit order events and returns an unsubscribe cleanup function. */
  bindOrderEvents(): () => void {
    const onCreated = (event: OrderCreatedEvent) => {
      void this.handleOrderCreated(event);
    };
    const onStatusChanged = (event: OrderStatusChangedEvent) => {
      void this.handleOrderStatusChanged(event);
    };
    const onRemoved = (event: OrderRemovedEvent) => {
      this.handleOrderRemoved(event);
    };

    orderEvents.on(ORDER_EVENTS.created, onCreated);
    orderEvents.on(ORDER_EVENTS.statusChanged, onStatusChanged);
    orderEvents.on(ORDER_EVENTS.removed, onRemoved);

    return () => {
      orderEvents.off(ORDER_EVENTS.created, onCreated);
      orderEvents.off(ORDER_EVENTS.statusChanged, onStatusChanged);
      orderEvents.off(ORDER_EVENTS.removed, onRemoved);
    };
  }
}
