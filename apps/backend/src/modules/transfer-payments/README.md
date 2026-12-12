# Transfer Payments Module

Bank transfer payments of WhatsApp orders while no payment gateway is active: the bot sends the
Admin's instructions, the customer sends a proof (photo or PDF) and staff verify the money in the
bank before the order reaches the kitchen.

## Flow

1. The bot creates the order. Without a gateway, `server.ts` calls `startForOrder`: it sets
   `orders.paymentDueAt` (now + `business_settings.paymentWindowMinutes`) and the bot sends
   `business_settings.transferInstructions`. Without instructions nothing starts: the bot says
   the team will send how to pay.
2. The customer sends a file. `receiveProof` attaches it only when exactly one WhatsApp order of
   theirs is still open and unpaid: it downloads it from Meta (Meta does not keep it), stores it
   privately and records a `PENDING` `BANK_TRANSFER` payment for the balance. No open order,
   several, or a failure: the chat goes to a person (handoff). Proofs are captured even when the
   bot is paused or a person has the chat; then nobody answers automatically.
3. Staff with `payments:confirm` review them in Caja:
   - **Confirm** with the amount seen in the bank (it may be less: partial payment). A full
     payment marks the order `PAID`, releases it to the kitchen (WhatsApp orders reach the KDS
     only when paid) and rejects as duplicates any other proof still waiting for that order.
   - **Reject** with a reason: the customer is told why and gets a fresh payment window.
4. Every minute: one reminder at half the window, and orders still `UNPAID` with no proof in
   review are cancelled by the system when the window ends (the customer is told). An order with
   a proof in review, or partially paid, is never cancelled automatically.

## Endpoints (`payments:confirm`)

- `GET /api/transfer-payments`: proofs waiting for review, oldest first. Phones only for staff
  who also hold `customers:view`.
- `GET /api/transfer-payments/:paymentId/proof`: the file, `Cache-Control: private, no-store`.
- `POST /api/transfer-payments/:paymentId/confirm` `{ amount, reference? }`.
- `POST /api/transfer-payments/:paymentId/reject` `{ reason }` (5–200 characters).

## Structure

- `transfer-payments.module.ts`: Composition root (service, router with real guards, due job).
- `transfer-payments.service.ts`: The flow above. Talks to orders only through
  `TransferOrdersPort`; `transfer-payments.orders-port.ts` is the real port on the orders public
  API (payment and order writes stay in the orders repositories).
- `transfer-payments.storage.ts`: Private proof storage. It follows `IMAGE_STORAGE_DRIVER`: a
  local directory the app never serves (`PAYMENT_PROOFS_LOCAL_DIR`, refused inside the public
  images directory) or a **private** Supabase bucket (`PAYMENT_PROOFS_SUPABASE_BUCKET`), read
  with the service role. Keys are generated here and anything else is refused.
- `transfer-payments.repository.ts`: Reads (open orders of a phone, pending proofs, due orders).
- `transfer-payments.constants.ts`: Accepted files (JPG, PNG, WebP, PDF up to 10 MB), limits
  and the customer messages.

## Invariants

- A proof never counts as money until a person confirms it; reports and balances only add
  `CONFIRMED` payments.
- Notifications never undo a review: if WhatsApp refuses the message (outside Meta's 24 h
  window), the review stays and the failure is logged.
- Reminders are claimed in the database, so a second instance or a slow tick never sends two.
