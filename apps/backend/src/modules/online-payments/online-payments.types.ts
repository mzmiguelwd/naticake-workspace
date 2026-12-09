/** Normalized gateway transaction (Wompi or the development fake). */
export interface GatewayTransaction {
  id: string;
  /** APPROVED is the only status that confirms a payment. */
  status: 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR' | 'PENDING' | string;
  amountInCents: number;
  paymentLinkId: string | null;
}

export interface CreateLinkInput {
  orderId: string;
  orderNumber: number;
  amountInCents: number;
  expiresAt: Date;
  description: string;
}

/** What the rest of the system needs from a payment gateway. */
export interface PaymentGateway {
  readonly name: 'wompi' | 'fake';
  createPaymentLink(input: CreateLinkInput): Promise<{ providerLinkId: string; url: string }>;
  /**
   * Authoritative read of a transaction (never trust the webhook body alone).
   * Returns null when the gateway does not know it.
   */
  getTransaction(transactionId: string): Promise<GatewayTransaction | null>;
}

/** Result of creating a link for the bot. */
export interface OrderPaymentLink {
  paymentUrl: string;
  expiresAt: Date;
}

/** Sends a WhatsApp message about an order to its customer (injected by the bot). */
export type OrderCustomerNotifier = (orderId: string, text: string) => Promise<void>;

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
