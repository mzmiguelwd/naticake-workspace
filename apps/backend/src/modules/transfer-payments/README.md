# Transfer Payments Module

Bank transfer payments of WhatsApp orders while no payment gateway is active: the bot sends the
Admin's instructions, the customer sends a proof (photo or PDF) in the chat and whoever answers
Chats verifies the money in the bank before the order reaches the kitchen.

## Flow

1. The bot creates the order. Without a gateway, `server.ts` calls `startForOrder`: it sets
   `orders.paymentDueAt` (now + `business_settings.paymentWindowMinutes`) and the bot sends
   `business_settings.transferInstructions`. Without instructions nothing starts: the bot says
   the team will send how to pay.
2. The customer sends a photo or PDF. With exactly one open WhatsApp order that still owes money,
   `receiveProof` records a `PENDING` `BANK_TRANSFER` payment for the balance that keeps only the
   **WhatsApp media id**: the file stays in WhatsApp. Either way the chat goes to "Esperan
   respuesta" (handoff), flagged "Pago por verificar" when a proof was recorded. Proofs are
   recorded even when the bot is paused or a person has the chat; then nobody answers
   automatically.
3. In the chat, staff with `transfers:verify` (Cashier, Kitchen and Dev by default) see the
   customer's open orders that still owe money, open the proof (streamed from WhatsApp for that
   request, `Cache-Control: private, no-store`) and:
   - **Confirm** an order with the amount seen in the bank (less means a partial payment). The
     latest proof of that order becomes the confirmed payment; without one (several orders, or a
     receipt shared another way) a confirmed transfer is recorded. A full payment marks the
     order `PAID`, releases it to the kitchen, rejects the other waiting proofs as duplicates and
     hands the chat back to the bot without a message (the customer already got the
     confirmation), unless another proof of that customer still waits. A partial payment or a
     rejection keeps the chat with the team.
   - **Reject** a proof with a reason: the customer is told why and gets a fresh window.
4. Every minute: one reminder at half the window, and orders still `UNPAID` with no proof in
   review are cancelled by the system when the window ends (the customer is told). An order with
   a proof in review, or partially paid, is never cancelled automatically.

## Endpoints (`transfers:verify`)

- `GET /api/transfer-payments?sessionId=`: open WhatsApp orders of the chat's customer that still
  owe money, with their waiting proofs.
- `GET /api/transfer-payments/:paymentId/proof`: the proof, fetched from WhatsApp.
- `POST /api/transfer-payments/orders/:orderId/confirm` `{ amount, reference? }`.
- `POST /api/transfer-payments/:paymentId/reject` `{ reason }` (5–200 characters).

## Structure

- `transfer-payments.module.ts`: Composition root (service, router with real guards, due job).
  `server.ts` injects WhatsApp's media download and the bot's customer notifier.
- `transfer-payments.service.ts`: The flow above. Talks to orders only through
  `TransferOrdersPort`; `transfer-payments.orders-port.ts` is the real port on the orders public
  API (payment and order writes stay in the orders repositories).
- `transfer-payments.repository.ts`: Reads (open orders of a phone or a chat, the proof's media
  id, due orders).
- `transfer-payments.constants.ts`: Accepted proof types (JPG, PNG, WebP, PDF), limits and the
  customer messages.

## Invariants

- No copy of a proof is ever stored by the app: only WhatsApp's media id. WhatsApp keeps the file
  for a limited time (about 30 days), long enough for a review.
- A proof never counts as money until a person confirms it; reports and balances only add
  `CONFIRMED` payments.
- Notifications never undo a review: if WhatsApp refuses the message (outside Meta's 24 h
  window), the review stays and the failure is logged.
- Reminders are claimed in the database, so a slow tick never sends two.
