# WhatsApp Module

Transport layer for the WhatsApp Cloud API (Meta): the webhook endpoint and the outbound client. It knows nothing about orders or conversations; it hands normalized messages to the bot (`modules/bot`).

## Endpoints

Mounted at `/webhooks/whatsapp` (public, no session: Meta calls it). Rate limited to 300 req/min.

- `GET /api/webhooks/whatsapp`: Meta verification handshake. Returns `hub.challenge` when `hub.mode = subscribe` and `hub.verify_token` matches `WHATSAPP_VERIFY_TOKEN`; otherwise `403`.
- `POST /api/webhooks/whatsapp`: Receives messages and delivery statuses. Verifies `X-Hub-Signature-256` (HMAC-SHA256 of the raw body with `WHATSAPP_APP_SECRET`, constant-time) and answers `401` on mismatch. Otherwise answers `200` immediately and processes the messages afterwards.

Both answer `503` when the WhatsApp credentials are missing (`WHATSAPP_NOT_CONFIGURED` internally; like every 5xx, the public code is masked as `INTERNAL_ERROR`).

## Invariants

- The raw body is read with `express.raw` (app.ts skips the global JSON parser for `/webhooks`), because the signature covers the exact bytes.
- A validly signed but unrecognized payload still gets `200`, so Meta does not retry it for hours.
- Delivery statuses are acknowledged and counted in logs, never sent to the bot.
- `createWhatsAppClient` exposes `sendText`, `sendButtons`, `sendList`, `sendProductList`, `sendTemplate` and `downloadMedia` (two-step: media id → short-lived URL, both authenticated). Interactive texts are clipped to Meta's limits (`WHATSAPP_LIMITS`) instead of being rejected.
- Graph calls (base URL, token, timeout, error parsing) go through `shared/meta/graph.client.ts`, shared with `modules/whatsapp-catalog`; Meta errors become `WhatsAppApiError` with `metaStatus`, never `status`.
