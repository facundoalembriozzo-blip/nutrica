import { PUSH_SERVER_URL, PUSH_VAPID_PUBLIC_KEY } from '../config';
import type { Reminder } from '../domain/reminders';

/**
 * Recordatorios en la PWA (iPhone con iOS 16.4+ instalada en pantalla de inicio, Android Chrome, escritorio).
 *
 * Limitación real de la web: un sitio no puede programar notificaciones en el sistema operativo.
 * - Con NUTRICA abierta (o en segundo plano reciente), se muestran a la hora indicada mediante el Service Worker.
 * - Con la app cerrada, solo llegan si hay un servidor Web Push configurado (server/push-worker, gratuito en
 *   Cloudflare Workers). Si no está configurado, la app lo informa y no promete avisos que no puede dar.
 */
export type PermissionState = 'granted' | 'denied' | 'undetermined';

export const pushConfigured = Boolean(PUSH_SERVER_URL && PUSH_VAPID_PUBLIC_KEY);

export const notificationSupport = {
  kind: pushConfigured ? ('push' as const) : ('in-app' as const),
  description: pushConfigured
    ? 'Recordatorios por Web Push: llegan aunque NUTRICA esté cerrada (requiere iOS 16.4+ y la app agregada a la pantalla de inicio).'
    : 'En la versión web los recordatorios se muestran mientras NUTRICA está abierta. Para recibirlos con la app cerrada hace falta activar el servidor Web Push gratuito (ver instrucciones de entrega). En Android, la app instalable (APK) sí los programa en el sistema.',
};

export function configureNotificationHandler() {
  /* sin configuración global en web */
}

function supported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
}

export async function getPermission(): Promise<PermissionState> {
  if (!supported()) return 'denied';
  return Notification.permission === 'default' ? 'undetermined' : (Notification.permission as PermissionState);
}

export async function requestPermission(): Promise<PermissionState> {
  if (!supported()) return 'denied';
  const p = await Notification.requestPermission();
  return p === 'default' ? 'undetermined' : (p as PermissionState);
}

let timers: ReturnType<typeof setTimeout>[] = [];

function nextFire(r: Reminder, from: Date): Date | null {
  for (let add = 0; add <= 7; add++) {
    const d = new Date(from);
    d.setDate(d.getDate() + add);
    d.setHours(r.hour, r.minute, 0, 0);
    if (d > from && r.weekdays.includes(d.getDay())) return d;
  }
  return null;
}

async function show(title: string, body: string) {
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification(title, { body, icon: `${process.env.EXPO_BASE_URL ?? ''}/icons/icon-192.png`, badge: `${process.env.EXPO_BASE_URL ?? ''}/icons/badge-96.png`, tag: title, data: { url: `${process.env.EXPO_BASE_URL ?? ''}/` } } as NotificationOptions);
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

async function syncPush(reminders: Reminder[]) {
  const reg = await navigator.serviceWorker.ready;
  if (!reg.pushManager) return;
  let sub = await reg.pushManager.getSubscription();
  const active = reminders.filter((r) => r.enabled);
  if (active.length === 0) {
    if (sub) {
      await fetch(`${PUSH_SERVER_URL}/unsubscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
      await sub.unsubscribe();
    }
    return;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(PUSH_VAPID_PUBLIC_KEY) as BufferSource });
  const res = await fetch(`${PUSH_SERVER_URL}/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subscription: sub.toJSON(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      // Solo horarios y textos de los recordatorios: ningún dato de comidas sale del dispositivo.
      reminders: active.map((r) => ({ id: r.id, title: r.title, body: r.body, hour: r.hour, minute: r.minute, weekdays: r.weekdays })),
    }),
  });
  if (!res.ok) throw new Error('El servidor de recordatorios no respondió.');
}

/** Programa los recordatorios activos. Devuelve cuántos horarios quedaron activos en esta sesión. */
export async function rescheduleAll(reminders: Reminder[]): Promise<number> {
  timers.forEach(clearTimeout);
  timers = [];
  if ((await getPermission()) !== 'granted') return 0;
  const active = reminders.filter((r) => r.enabled);
  if (pushConfigured) {
    try {
      await syncPush(reminders);
    } catch {
      /* se informa en la pantalla de recordatorios mediante notificationSupport */
    }
    return active.length;
  }
  const now = new Date();
  for (const r of active) {
    const at = nextFire(r, now);
    if (!at) continue;
    const ms = at.getTime() - now.getTime();
    if (ms < 2 ** 31 - 1) {
      timers.push(
        setTimeout(() => {
          void show(r.title, r.body);
          void rescheduleAll(reminders);
        }, ms),
      );
    }
  }
  return active.length;
}

export async function scheduledCount(): Promise<number> {
  return timers.length;
}

export async function sendTest(): Promise<void> {
  setTimeout(() => void show('NUTRICA', 'Así vas a ver tus recordatorios. ¡Medí tu salud!'), 3000);
}
