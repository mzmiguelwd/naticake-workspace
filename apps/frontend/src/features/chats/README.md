# Chats

WhatsApp inbox shared by Caja and Cocina (`/chats`, `chats:view`; answering needs `chats:handoff`).
Master-detail (`MasterDetailLayout`): the list stays visible next to the open conversation on
desktop; on phones the conversation fills the screen. The open chat is in the URL (`?id=`).

## Screens

- `ChatInbox`: "Esperando" (handed to a person, oldest first) and "Con el asistente". A chat
  whose customer sent a transfer proof shows "Pago por verificar".
- `ChatConversationPanel`: bubbles by author (`ChatMessageBubble`: cliente, asistente, equipo),
  WhatsApp formatting (`chats.format.ts`, `MessageContent`), take, reply and release. With
  `transfers:verify`, the payments panel of `features/transfer-payments` sits under the header.
- A customer's photo or PDF opens in `RemoteFileDialog`, fetched from WhatsApp on demand (the
  app keeps no copy).

## Data

`GET /api/chats?status=`, `GET /api/chats/:id`, `GET /api/chats/:id/messages/:messageId/media`,
`POST /api/chats/:id/take|messages|release`,
refreshed with `usePolling`. The bottom navigation shows the waiting count (`useWaitingChats`).

## Rules worth knowing

- Writing to a chat still with the bot takes it first; the bot stops answering.
- After 24 h without customer messages WhatsApp only accepts templates: the composer says so.
- Releasing restarts the bot's flow and keeps the customer's cart.
