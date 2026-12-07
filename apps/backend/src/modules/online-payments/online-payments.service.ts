import { randomUUID } from 'node:crypto';

import type { Logger } from 'pino';

import { requestContextStore } from '../../shared/context/index.js';
import { MINUTE_MS } from '../../shared/time/time.constants.js';
import type { OnlinePaymentsRepository } from './online-payments.repository.js';
import type {
  GatewayTransaction,
  OrderCustomerNotifier,
  OrderPaymentLink,
  PaymentGateway,
} from './online-payments.types.js';

const toCents = (amount: number) => Math.round(amount * 100);
const formatCop = (amount: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
    .format(amount)
    .replace(/\s/g, '');

export const EXPIRED_CANCEL_REASON = 'Pago en línea no recibido antes del vencimiento del link.';

/** Customer-facing messages (Spanish). */
export const PAYMENT_MESSAGES = {
  approved: (orderNumber: number, total: number) =>
    `✅ ¡Pago recibido! Tu pedido *#${orderNumber}* por *${formatCop(total)}* quedó confirmado y ya pasó a preparación 👩‍🍳. Te aviso cuando esté listo.`,
  expired: (orderNumber: number) =>
    `⌛ El link de pago del pedido *#${orderNumber}* venció y el pedido se canceló. Si todavía lo quieres, escríbeme y lo armamos de nuevo 🍪`,
} as const;

/** Ports to the orders module (injected, so this service is testable without a database). */
export interface OrdersPort {
  recordGatewayPayment(input: {
    orderId: string;
    amount: number;
    transactionId: string;
    isTest: boolean;
  }): Promise<'recorded' | 'already_paid' | 'cancelled' | 'rejected'>;
  /** Puts the paid order on the kitchen screen (KDS). */
  releaseToKitchen(orderId: string): Promise<void>;
  /** Cancels an unpaid order whose link expired. Returns false if it could not be cancelled. */
  cancelUnpaid(orderId: string, isTest: boolean, reason: string): Promise<boolean>;
}

export interface OnlinePaymentsServiceDeps {
  gateway: PaymentGateway;
  repository: OnlinePaymentsRepository;
  orders: OrdersPort;
  notify: OrderCustomerNotifier;
  getLinkTtlMinutes: () => Promise<number>;
  logger: Logger;
  now?: () => Date;
}

/** Runs `task` inside a system request context (data scope and logs need one). */
function asSystem<T>(isTest: boolean, task: () => Promise<T>): Promise<T> {
  return requestContextStore.run(
    {
      userId: null,
      systemRole: null,
      isTest,
      requestId: `payments-${randomUUID()}`,
      actor: 'system',
    },
    task,
  );
}

export function createOnlinePaymentsService(deps: OnlinePaymentsServiceDeps) {
  const now = deps.now ?? (() => new Date());
  // Serializes confirmations of the same link (webhook retries, simultaneous events).
  const inFlight = new Map<string, Promise<unknown>>();

  async function confirm(transaction: GatewayTransaction): Promise<'confirmed' | 'ignored'> {
    if (transaction.status !== 'APPROVED' || !transaction.paymentLinkId) return 'ignored';

    const link = await deps.repository.findByProviderLinkId(transaction.paymentLinkId);
    if (!link) {
      deps.logger.warn(
        { transactionId: transaction.id },
        'Approved transaction for an unknown payment link',
      );
      return 'ignored';
    }
    if (link.status === 'PAID') return 'ignored';

    if (transaction.amountInCents !== toCents(link.amount)) {
      deps.logger.error(
        {
          transactionId: transaction.id,
          linkId: link.id,
          expected: toCents(link.amount),
          received: transaction.amountInCents,
        },
        'Gateway amount does not match the payment link: payment NOT recorded',
      );
      return 'ignored';
    }

    const result = await asSystem(link.isTest, () =>
      deps.orders.recordGatewayPayment({
        orderId: link.orderId,
        amount: link.amount,
        transactionId: transaction.id,
        isTest: link.isTest,
      }),
    );

    if (result === 'cancelled' || result === 'rejected') {
      // Money arrived for an order that can no longer take it (e.g. paid after expiring).
      deps.logger.error(
        { transactionId: transaction.id, orderId: link.orderId, result },
        'Gateway payment could not be applied to the order: manual review / refund needed',
      );
      await deps.repository.markPaid(link.id, transaction.id, now());
      return 'ignored';
    }

    await deps.repository.markPaid(link.id, transaction.id, now());
    if (result === 'already_paid') return 'ignored';

    await asSystem(link.isTest, () => deps.orders.releaseToKitchen(link.orderId));
    const order = await deps.repository.findOrderForPayment(link.orderId);
    if (order) {
      await deps
        .notify(link.orderId, PAYMENT_MESSAGES.approved(order.orderNumber, order.total))
        .catch((error: unknown) => {
          deps.logger.error(
            { err: error, orderId: link.orderId },
            'Could not notify the customer of the payment',
          );
        });
    }

    deps.logger.info(
      { orderId: link.orderId, transactionId: transaction.id },
      'Online payment confirmed',
    );
    return 'confirmed';
  }

  return {
    gatewayName: deps.gateway.name,

    /** Creates a single-use link for the full order total (bot, right after create_order). */
    async createForOrder(orderId: string): Promise<OrderPaymentLink> {
      const order = await deps.repository.findOrderForPayment(orderId);
      if (!order) throw new Error(`Order ${orderId} not found for payment link`);

      const expiresAt = new Date(now().getTime() + (await deps.getLinkTtlMinutes()) * MINUTE_MS);
      const { providerLinkId, url } = await deps.gateway.createPaymentLink({
        orderId: order.id,
        orderNumber: order.orderNumber,
        amountInCents: toCents(order.total),
        expiresAt,
        description: `Pedido #${order.orderNumber} de Naticake`,
      });

      await deps.repository.createLink({
        orderId: order.id,
        provider: deps.gateway.name,
        providerLinkId,
        url,
        amount: order.total,
        expiresAt,
        isTest: order.isTest,
      });

      return { paymentUrl: url, expiresAt };
    },

    /**
     * Handles a transaction reported by the gateway (webhook). The transaction is re-read
     * from the gateway: the webhook body is only a hint.
     */
    async handleTransaction(transactionId: string): Promise<'confirmed' | 'ignored'> {
      const transaction = await deps.gateway.getTransaction(transactionId);
      if (!transaction) return 'ignored';

      const key = transaction.paymentLinkId ?? transaction.id;
      const previous = inFlight.get(key) ?? Promise.resolve();
      const run = previous.then(
        () => confirm(transaction),
        () => confirm(transaction),
      );
      inFlight.set(key, run);
      try {
        return await run;
      } finally {
        if (inFlight.get(key) === run) inFlight.delete(key);
      }
    },

    /** Expires overdue links and cancels their unpaid orders (runs every minute). */
    async expireOverdueLinks(): Promise<number> {
      const expired = await deps.repository.expireDue(now());

      for (const link of expired) {
        try {
          const order = await deps.repository.findOrderForPayment(link.orderId);
          if (!order || order.paymentStatus === 'PAID' || order.status !== 'PENDING') continue;

          const cancelled = await asSystem(link.isTest, () =>
            deps.orders.cancelUnpaid(link.orderId, link.isTest, EXPIRED_CANCEL_REASON),
          );
          if (cancelled)
            await deps.notify(link.orderId, PAYMENT_MESSAGES.expired(order.orderNumber));
        } catch (error) {
          deps.logger.error({ err: error, linkId: link.id }, 'Failed to expire payment link');
        }
      }

      return expired.length;
    },
  };
}

export type OnlinePaymentsService = ReturnType<typeof createOnlinePaymentsService>;
