# Transferencias por verificar

Caja → **Por verificar** (`/pos?tab=proofs`, `payments:confirm`): bank transfer proofs that
WhatsApp customers sent for their orders while no payment gateway is active.

## Screens

- `components/ProofsTab`: the list, oldest first, with an intro reminding to check the bank.
- `components/ProofCard`: order, customer (phone only with `customers:view`), pickup or delivery
  and date, amount of the proof and balance of the order.
- `components/ProofFileDialog`: the image, or a button to open the PDF in a new tab. The file is
  downloaded with the session into a temporary object URL, released when the dialog closes.
- `components/ConfirmProofDialog`: the amount seen in the bank (the claimed one by default, never
  above the balance) and an optional reference. Confirming the full balance releases the order to
  the kitchen.
- `components/RejectProofDialog`: a reason (suggested or written) that the customer receives by
  WhatsApp, with a new window to send another proof.

## Data

`GET /api/transfer-payments` (polled every 30 s from `PosView` with `usePendingProofs`),
`GET /api/transfer-payments/:id/proof` (`requestBlob`), `POST .../confirm` and `POST .../reject`.

## Code

Spanish copy, limits and suggested reasons in `transfer-payments.constants.ts`; amount and reason
validation in `transfer-payments.utils.ts`; both tested in `__tests__/`, with the confirm dialog.
