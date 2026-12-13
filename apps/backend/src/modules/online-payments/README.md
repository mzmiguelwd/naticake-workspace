# Online Payments Module

Online payment of WhatsApp orders through a payment gateway: Wompi in sandbox/production, or a fake gateway in development.

## Flow

1. The bot creates the order and calls `createForOrder`: a **single-use link** for the exact total, valid for `business_settings.paymentWindowMinutes`.
2. The customer pays on Wompi's checkout. Wompi calls `POST /api/webhooks/wompi`.
3. The event checksum is verified (SHA-256 of the `signature.properties` values + `timestamp` + `WOMPI_EVENTS_SECRET`, constant-time). Forged events get `401`.
4. The transaction is **re-read from Wompi** (`GET /transactions/:id`); the webhook body is only a hint.
5. An `APPROVED` transaction whose amount matches the link is recorded through the orders payments service (`method = PAYMENT_GATEWAY`, `confirmedById = null`). The link becomes `PAID`.
6. The order is released to the kitchen (WhatsApp orders appear in the KDS only when `PAID`) and the customer gets a WhatsApp confirmation.
7. Every minute, overdue `ACTIVE` links become `EXPIRED` and their unpaid orders are cancelled by the system with a reason; the customer is told.

## Structure

- `online-payments.module.ts`: Composition root. Picks the gateway from the config, mounts the webhook routers and starts the expiration job.
- `online-payments.service.ts`: Link creation, confirmation and expiration. It talks to orders only through `OrdersPort` (`online-payments.types.ts`).
- `online-payments.orders-port.ts`: The real port, built on the orders public API (record payment, release to the kitchen, cancel unpaid).
- `gateways/`: `PaymentGateway` implementations: `wompi.gateway.ts` (links, transaction reads, event checksum) and `fake.gateway.ts` (development).
- `wompi-webhook.routes.ts` and `fake-checkout.routes.ts`: The public endpoints under `/webhooks`. They skip the global rate limiter, so the module puts each one behind its own (`PAYMENT_ROUTES_RATE_LIMIT`).
- `online-payments.constants.ts` / `online-payments.errors.ts`: Customer messages, the checkout page copy and error codes.

Adding a gateway means implementing `PaymentGateway` and adding its webhook route; the service does not change.

## Invariants

- One `ACTIVE` link per order (partial unique index); a new link cancels the previous one.
- Idempotent: an already `PAID` link or an already paid order never records a second payment or notification. Confirmations of the same link are serialized in-process.
- A gateway amount different from the link is never recorded (logged as an error for review).
- Money received for an order that was already cancelled is logged for a manual refund.
- The fake gateway serves `GET/POST /webhooks/fake-pay/:linkId` at `PUBLIC_API_URL`. As the main gateway (`PAYMENT_GATEWAY=fake`) it is refused in production; for test orders only it is allowed (next point).
- `TEST_PAYMENT_GATEWAY=fake` builds a second runtime with `testOrdersOnly`: test orders (test phones, Dev role) get simulated links, also in production, while real orders keep Wompi or bank transfers. That runtime refuses to create a link for a real order and ignores any approval of one. One expiration job serves every link, whichever checkout created it.
- Fake links live in memory: a restart forgets them, and paying an old link answers "not found" (the bot can create a new order).
