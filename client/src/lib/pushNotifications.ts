import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { getApiUrl } from '../config/api';
import { APP_VERSION } from '../config/version';

const PUSH_TOKEN_KEY = 'eraspin_push_token';

export interface PushTapAction {
  type: 'match_invite' | 'friend_request' | 'app_update' | 'unknown';
  roomCode?: string;
  inviteId?: number;
  version?: string;
}

let listenersAttached = false;
let currentActionHandler: ((action: PushTapAction) => void) | null = null;
let currentAuthFetch: ((path: string, init?: RequestInit) => Promise<Response>) | null = null;

async function syncTokenToServer(token: string) {
  if (!token || !currentAuthFetch) return;
  try {
    localStorage.setItem(PUSH_TOKEN_KEY, token);
  } catch {
    // ignore storage errors
  }
  try {
    const platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
    await currentAuthFetch('/api/auth/push-token', {
      method: 'POST',
      body: JSON.stringify({
        token,
        platform,
        appVersion: APP_VERSION,
      }),
    });
  } catch {
    // Retry automatically on next app resume
  }
}

export async function initNativePushNotifications(
  authFetch: (path: string, init?: RequestInit) => Promise<Response>,
  onAction: (action: PushTapAction) => void
): Promise<void> {
  currentAuthFetch = authFetch;
  currentActionHandler = onAction;

  if (!Capacitor.isNativePlatform()) {
    // Web: passively request Notification permission only if already granted; otherwise user can enable in Profile/Banner
    return;
  }

  try {
    // Create high-priority Android channels for invites & app updates
    if (Capacitor.getPlatform() === 'android') {
      await PushNotifications.createChannel({
        id: 'eraspin_invites',
        name: 'Invitaciones y Amigos',
        description: 'Avisos cuando un amigo te invita a una sala Live Party o te envía solicitud',
        importance: 5,
        visibility: 1,
        vibration: true,
        sound: 'default',
      }).catch(() => {});

      await PushNotifications.createChannel({
        id: 'eraspin_updates',
        name: 'Actualizaciones de EraSpin',
        description: 'Avisos cuando hay una nueva versión lista para actualizar',
        importance: 4,
        visibility: 1,
        vibration: true,
        sound: 'default',
      }).catch(() => {});
    }

    if (!listenersAttached) {
      listenersAttached = true;

      await PushNotifications.addListener('registration', (token) => {
        if (token?.value) {
          void syncTokenToServer(token.value);
        }
      });

      await PushNotifications.addListener('registrationError', (err) => {
        console.warn('[Push] Registration unavailable:', err?.error || err);
      });

      await PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
        const data = (notification?.notification?.data || {}) as Record<string, string>;
        const rawType = String(data.type || '');
        if (rawType === 'match_invite' && data.roomCode) {
          currentActionHandler?.({
            type: 'match_invite',
            roomCode: String(data.roomCode).trim().toUpperCase(),
            inviteId: data.inviteId ? Number(data.inviteId) : undefined,
          });
        } else if (rawType === 'friend_request') {
          currentActionHandler?.({ type: 'friend_request' });
        } else if (rawType === 'app_update') {
          currentActionHandler?.({
            type: 'app_update',
            version: data.version ? String(data.version) : undefined,
          });
        }
      });
    }

    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') {
      return;
    }

    // Re-sync cached token immediately while FCM refreshes
    try {
      const cached = localStorage.getItem(PUSH_TOKEN_KEY);
      if (cached) {
        void syncTokenToServer(cached);
      }
    } catch {
      // ignore
    }

    await PushNotifications.register();
  } catch (err) {
    console.warn('[Push] Init skipped safely:', err);
  }
}

export async function unregisterCurrentPushToken(authToken: string | null): Promise<void> {
  let token: string | null = null;
  try {
    token = localStorage.getItem(PUSH_TOKEN_KEY);
  } catch {
    token = null;
  }
  if (!token || !authToken) return;
  try {
    await fetch(getApiUrl('/api/auth/push-token'), {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ token }),
    });
  } catch {
    // ignore offline logout
  }
}

// --- Web Browser Background Notification Helpers ---
export function getWebNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window) || Capacitor.isNativePlatform()) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestWebNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window) || Capacitor.isNativePlatform()) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showWebBackgroundNotification(
  title: string,
  body: string,
  onClick?: () => void
): void {
  if (
    typeof window === 'undefined' ||
    Capacitor.isNativePlatform() ||
    !('Notification' in window) ||
    Notification.permission !== 'granted' ||
    !document.hidden
  ) {
    return;
  }

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: `eraspin-${Date.now()}`,
  };

  // Android Chrome forbids `new Notification()` and requires ServiceWorkerRegistration.showNotification()
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (reg && typeof reg.showNotification === 'function') {
          return reg.showNotification(title, options);
        }
        const n = new Notification(title, options);
        n.onclick = () => {
          window.focus();
          onClick?.();
          n.close();
        };
      })
      .catch(() => {
        try {
          const n = new Notification(title, options);
          n.onclick = () => {
            window.focus();
            onClick?.();
            n.close();
          };
        } catch {
          // ignore browser restriction
        }
      });
    return;
  }

  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      onClick?.();
      n.close();
    };
  } catch {
    // ignore browser restriction
  }
}
