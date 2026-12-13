# Running the WhatsApp Bot Locally

Meta delivers webhooks over the internet, so the local backend needs a public HTTPS URL. Use an
**ngrok free static domain**: the URL never changes, so Meta and `.env` are configured once.
(Cloudflare quick tunnels also work, but their URL changes on every start and they are
rate-limited, `429 Tunnelstore request failed`.)

## One-time setup

1. Create a free account at [ngrok.com](https://ngrok.com) and link the CLI:
   `ngrok config add-authtoken <token>` (the token stays in ngrok's local config, never in git).
2. Dashboard → **Domains**: claim the free static domain (`<name>.ngrok-free.app`).
3. Meta (developers.facebook.com → your app → WhatsApp → Configuration): callback URL
   `https://<name>.ngrok-free.app/webhooks/whatsapp`, verify token = `WHATSAPP_VERIFY_TOKEN`,
   and subscribe the `messages` field. The backend must be running to verify.
4. `apps/backend/.env`: `PUBLIC_API_URL="https://<name>.ngrok-free.app"` and
   `PAYMENT_GATEWAY="fake"` (see [`environment.md`](environment.md)).

## Every session

```bash
npm run dev:backend
ngrok http --url=<name>.ngrok-free.app 3000
```

- `http://localhost:4040` shows every request that reaches the tunnel (useful to debug webhooks).
- On the free plan, opening a tunnel URL **in a browser** shows an ngrok warning page once
  ("Visit Site"). It only affects the fake checkout page; Meta's webhooks are not browsers.
- Only phones registered in the Dev screen's test phones create test data (`isTest`), visible to
  the Dev role only.

## Troubleshooting

| Symptom                            | Check                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------- |
| No request reaches the backend     | Tunnel running? `https://<name>.ngrok-free.app/health` answers? Meta callback URL equal? |
| Meta "verify" fails                | Backend running, `WHATSAPP_VERIFY_TOKEN` matches the token typed in Meta                 |
| Requests arrive with `401`         | `WHATSAPP_APP_SECRET` must be the app secret of the same Meta app                        |
| Messages arrive, the bot is silent | Settings → bot enabled; the chat may be with a person (Chats → "Devolver al asistente")  |
