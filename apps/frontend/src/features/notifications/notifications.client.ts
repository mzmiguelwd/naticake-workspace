import { notificationsApi } from './notifications.api';
import { base64UrlToBytes } from './notifications.utils';

export type EnableResult = 'enabled' | 'denied' | 'not-configured';

async function registration(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.ready;
}

/** The subscription of this device, if notifications are on. */
export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator)) return null;
  return (await registration()).pushManager.getSubscription();
}

/** Asks for permission (must follow a tap), subscribes and tells the server. */
export async function enableNotifications(): Promise<EnableResult> {
  const { publicKey } = await notificationsApi.getConfig();
  if (!publicKey) return 'not-configured';

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return 'denied';

  const pushManager = (await registration()).pushManager;
  const subscription =
    (await pushManager.getSubscription()) ??
    (await pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(publicKey),
    }));
  await notificationsApi.subscribe(subscription.toJSON());
  return 'enabled';
}

/** Stops notifications on this device, on the server first (it needs the session). */
export async function disableNotifications(): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await notificationsApi.unsubscribe(subscription.endpoint);
  await subscription.unsubscribe();
}

const LOGOUT_TIMEOUT_MS = 2_000;

/** On sign-out the next person on this phone must not get the previous one's alerts. */
export async function disableNotificationsOnLogout(): Promise<void> {
  try {
    await Promise.race([
      disableNotifications(),
      new Promise((resolve) => setTimeout(resolve, LOGOUT_TIMEOUT_MS)),
    ]);
  } catch {
    // Never blocks the sign-out.
  }
}
