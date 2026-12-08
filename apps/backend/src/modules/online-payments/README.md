# Online Payments Module

Online payment of WhatsApp orders through a payment gateway: Wompi in sandbox/production, or a fake gateway in development.

## Flow

1. The bot creates the order and calls `createForOrder`: a **single-use link** for the exact total, valid for `business_settings.paymentLinkTtlMinutes`.
2. The customer pays on Wompi's checkout. Wompi calls `POST /api/webhooks/wompi`.
3. The event checksum is verified (SHA-256 of the `signature.properties` values + `timestamp` + `WOMPI_EVENTS_SECRET`, constant-time). Forged events get `401`.
4. The transaction is **re-read from Wompi** (`GET /transactions/:id`); the webhook body is only a hint.
5. An `APPROVED` transaction whose amount matches the link is recorded through the orders payments service (`method = PAYMENT_GATEWAY`, `confirmedById = null`). The link becomes `PAID`.
6. The order is released to the kitchen (WhatsApp orders appear in the KDS only when `PAID`) and the customer gets a WhatsApp confirmation.
7. Every minute, overdue `ACTIVE` links become `EXPIRED` and their unpaid orders are cancelled by the system with a reason; the customer is told.

## Invariants

- One `ACTIVE` link per order (partial unique index); a new link cancels the previous one.
- Idempotent: an already `PAID` link or an already paid order never records a second payment or notification. Confirmations of the same link are serialized in-process.
- A gateway amount different from the link is never recorded (logged as an error for review).
- Money received for an order that was already cancelled is logged for a manual refund.
- The fake gateway (`PAYMENT_GATEWAY=fake`, served at `PUBLIC_API_URL`) serves `GET/POST /webhooks/fake-pay/:linkId` and is refused in production by the environment validation.
