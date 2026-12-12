# Transferencias en el chat

WhatsApp bank transfers are verified inside the chat (`ChatConversationPanel`), by staff with
`transfers:verify` (Cashier and Kitchen by default; the Admin always).

## Screens

- `components/ChatTransfersPanel`: under the chat header, the customer's WhatsApp orders that
  still owe money. Collapsible; it opens by itself while a proof waits and hides when nothing is
  owed. It reloads when the conversation gets new messages, so a new proof shows up at once.
- `components/TransferOrderItem`: an order with its balance, pickup or delivery and date, and
  whether a proof is waiting: Ver comprobante, Rechazar (only with a proof) and Confirmar pago
  (also without a proof, for a customer with several orders or a receipt shared another way).
- `components/ConfirmTransferDialog`: the amount seen in the bank (the proof's amount or the
  balance by default, never above the balance) and an optional reference.
- `components/RejectProofDialog`: a suggested or written reason that the customer receives by
  WhatsApp, with a new window to send another proof.
- The proof opens in the shared `components/ui/RemoteFileDialog`, fetched from WhatsApp on
  demand: no copy is kept by the app or the browser.

## Data

`GET /api/transfer-payments?sessionId=`, `GET /api/transfer-payments/:paymentId/proof`,
`POST /api/transfer-payments/orders/:orderId/confirm`, `POST /api/transfer-payments/:paymentId/reject`.

## Code

Spanish copy, limits and suggested reasons in `transfer-payments.constants.ts`; amount and reason
validation in `transfer-payments.utils.ts`; both tested in `__tests__/`, with the confirm dialog.
