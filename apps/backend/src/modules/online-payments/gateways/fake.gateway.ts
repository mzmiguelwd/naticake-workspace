import { randomUUID } from 'node:crypto';

import type {
  CreateLinkInput,
  GatewayTransaction,
  PaymentGateway,
} from '../online-payments.types.js';

export interface FakeGateway extends PaymentGateway {
  /** Simulates the customer paying the link; returns the approved transaction. */
  approve(providerLinkId: string): GatewayTransaction | null;
  findLink(providerLinkId: string): (CreateLinkInput & { providerLinkId: string }) | null;
}

/**
 * Development-only gateway: the "payment link" is a page served by this backend with a
 * button that simulates an approved payment. It drives exactly the same confirmation flow
 * as Wompi, so the whole bot can be tested without gateway credentials.
 */
export function createFakeGateway({ publicBaseUrl }: { publicBaseUrl: string }): FakeGateway {
  const links = new Map<string, CreateLinkInput & { providerLinkId: string }>();
  const transactions = new Map<string, GatewayTransaction>();
  const base = publicBaseUrl.replace(/\/$/, '');

  return {
    name: 'fake',

    async createPaymentLink(input) {
      const providerLinkId = `fake_${randomUUID()}`;
      links.set(providerLinkId, { ...input, providerLinkId });
      return { providerLinkId, url: `${base}/webhooks/fake-pay/${providerLinkId}` };
    },

    async getTransaction(transactionId) {
      return transactions.get(transactionId) ?? null;
    },

    findLink(providerLinkId) {
      return links.get(providerLinkId) ?? null;
    },

    approve(providerLinkId) {
      const link = links.get(providerLinkId);
      if (!link) return null;

      const transaction: GatewayTransaction = {
        id: `fake-tx-${randomUUID()}`,
        status: 'APPROVED',
        amountInCents: link.amountInCents,
        paymentLinkId: providerLinkId,
      };
      transactions.set(transaction.id, transaction);
      return transaction;
    },
  };
}
