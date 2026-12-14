/*
 * Staff push notifications. The generated service worker imports this file (vite.config.ts,
 * workbox.importScripts). The backend sends { title, body, url, tag }: no customer data.
 */
/* global self */

const FALLBACK_URL = '/chats';

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }

  const title = typeof data.title === 'string' ? data.title : 'Naticake';
  // Only paths of this app: a notification never opens another site.
  const url = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : FALLBACK_URL;

  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === 'string' ? data.body : '',
      icon: '/pwa-192.png',
      badge: '/pwa-192.png',
      tag: typeof data.tag === 'string' ? data.tag : undefined,
      renotify: true,
      data: { url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.url ?? FALLBACK_URL;
  const url = new URL(path, self.location.origin).href;

  event.waitUntil(
    (async () => {
      // Reuse the open app when there is one; otherwise open it.
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (new URL(client.url).origin !== self.location.origin) continue;
        await client.focus();
        if ('navigate' in client) await client.navigate(url);
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
