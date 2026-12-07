# Bot Module

WhatsApp conversation engine: records every customer message, keeps one chat session per customer (24 h window), and produces the bot's replies. Transport (Meta webhook and Cloud API client) lives in `modules/whatsapp`.

## Flow

1. `modules/whatsapp` verifies the signature, answers `200` and calls `handleInbound`.
2. `bot.inbound.ts` normalizes the phone and, serialized per phone (`PhoneQueue`), records the message (`bot.repository.ts`): resolves or creates the customer (`isTest` from `TestPhone`), reuses the open session or opens a new one, and stores a `USER` `ChatMessage` deduplicated by `waMessageId`.
3. Unsupported types (audio, video, stickers, location) get a fixed fallback reply.
4. Supported messages schedule the session in `BurstDebouncer`: the bot answers 2 s after the customer's last message, so a burst gets one reply.
5. The session processor builds and sends the reply (`bot.outbound.ts` splits it in chunks of at most 1,500 characters and stores each as an `ASSISTANT` message).

## Invariants

- The message is always stored; the bot never answers when the session is in `HANDOFF` or when the Admin paused it (`business_settings.botEnabled`).
- A session expires 24 h after the customer's last message; a later message closes it and opens a fresh one with an empty context.
- At most one open (`ACTIVE`/`HANDOFF`) session per customer (partial unique index); a race retries the transaction.
- Scheduling is in-process (single Render instance). Scaling out requires pg-boss (HT-13).
