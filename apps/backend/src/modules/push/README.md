# Push Module

Notifications for the staff on their own devices (Web Push, with VAPID keys), even with the app
closed. Today one alert: a customer sent a transfer proof in WhatsApp.

## Endpoints

All behind `authenticate` and their own rate limiter (`PUSH_RATE_LIMIT`).

- `GET /api/push/config`: `{ publicKey }`, the VAPID public key the browser needs (null when the
  keys are not configured).
- `POST /api/push/subscriptions`: saves this device (`PushSubscription.toJSON()` from the
  browser; the endpoint must be https). A device signed in again by someone else moves to them.
- `DELETE /api/push/subscriptions`: `{ endpoint }`, only the owner's device.

## Who receives what

- `alerts.proofReceived` is raised by the bot when a file arrives (`staffAlerts` in
  `createBotRuntime`). It is not awaited: the customer's answer never waits on the push services.
- Real proofs reach active users whose role verifies transfers (`transfers:verify`) and the Admin;
  test proofs reach only the Dev role, titled "[Prueba]".
- The text has the order number and nothing about the customer (it shows on lock screens). It
  opens `/chats?id=<session>`; `tag` keeps one notification per conversation.
- Push services answer 404/410 for subscriptions that no longer exist: those rows are deleted.

## Configuration

`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:` or `https:`), all three or
none (`pushConfigFrom`). Generate the pair once with `npx web-push generate-vapid-keys`. Without
them the module stays mounted, answers `publicKey: null` and sends nothing.

## Data

`push_subscriptions` (migration `20261214190000_push_subscriptions`): endpoint (unique), the two
keys, the user agent, deleted with the user (cascade). RLS on, like every table.
