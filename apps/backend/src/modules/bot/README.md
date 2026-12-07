# Bot Module

WhatsApp conversation engine: records every customer message, keeps one chat session per customer (24 h window), and produces the bot's replies. Transport (Meta webhook and Cloud API client) lives in `modules/whatsapp`.

## Flow

1. `modules/whatsapp` verifies the signature, answers `200` and calls `handleInbound`.
2. `bot.inbound.ts` normalizes the phone and, serialized per phone (`PhoneQueue`), records the message (`bot.repository.ts`): resolves or creates the customer (`isTest` from `TestPhone`), reuses the open session or opens a new one, and stores a `USER` `ChatMessage` deduplicated by `waMessageId`.
3. Unsupported types (audio, video, stickers, location) get a fixed fallback reply.
4. Supported messages schedule the session in `BurstDebouncer`: the bot answers 2 s after the customer's last message, so a burst gets one reply.
5. The session processor builds and sends the reply. With `GEMINI_API_KEY` it is the LLM orchestrator (`bot.orchestrator.ts`); without it, a fixed greeting (`bot.processor.ts`). The reply (`bot.outbound.ts` splits it in chunks of at most 1,500 characters and stores each as an `ASSISTANT` message).

## LLM orchestrator

- `llm/`: provider-agnostic `LlmProvider` contract and the Gemini REST adapter (20 s timeout, 2 retries on 429/5xx, thought signatures echoed back within a turn).
- `bot.prompt.ts`: Spanish system prompt with the current Bogota time, the next 7 days of business hours, the delivery policy and the conversation state.
- `tools/`: Zod-validated tools (`get_menu`, `update_cart`, `get_available_times`, `set_delivery`, `create_order`, `get_order_status`, `request_human`). Money is always computed server-side in integer cents; the model copies `formattedSummary`.
- `create_order` reuses the POS `orderCreationService` (`source = WHATSAPP`, `createdById = null`, `chatSessionId`), and a repeated confirmation never creates a second order.
- Invalid arguments and unknown tools are returned to the model as tool output; at most 5 tool executions per turn. A permanent LLM failure sends a fallback message and sets `context.needsHuman`.

## Invariants

- The message is always stored; the bot never answers when the session is in `HANDOFF` or when the Admin paused it (`business_settings.botEnabled`).
- A session expires 24 h after the customer's last message; a later message closes it and opens a fresh one with an empty context.
- At most one open (`ACTIVE`/`HANDOFF`) session per customer (partial unique index); a race retries the transaction.
- Scheduling is in-process (single Render instance). Scaling out requires pg-boss (HT-13).
