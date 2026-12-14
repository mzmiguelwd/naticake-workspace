# Notifications

Push notifications for the staff, on the device itself, even with the app closed: today, when a
customer sends a transfer proof in WhatsApp (backend `push` module).

- `NotificationsCard` (in Perfil, for roles that verify transfers) turns them on or off for this
  device. Turning them on must follow a tap: the browser asks for permission then.
- `notifications.client.ts`: permission, `PushManager.subscribe` with the server's VAPID key, and
  the calls to `/api/push`. Signing out turns them off on this device (`AppLayout`), so the next
  person on a shared phone does not get the previous one's alerts.
- `public/push-sw.js`, imported by the generated service worker, shows the notification and opens
  the chat when it is tapped (`/chats?id=…`). The text never includes customer names or phones.
- iPhone: only in the app added to the home screen (iOS 16.4 or newer). Android: any Chrome.
