import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Reminder } from '../domain/reminders';
import { weeklyTriggers } from '../domain/reminders';

/**
 * Recordatorios con notificaciones LOCALES (Android / iOS nativo): las programa el sistema operativo,
 * funcionan con la app cerrada y no dependen de ningún servidor.
 */
const CHANNEL = 'recordatorios';

export type PermissionState = 'granted' | 'denied' | 'undetermined';

export const pushConfigured = false;

export const notificationSupport: { kind: 'local' | 'push' | 'in-app'; description: string } = {
  kind: 'local',
  description: 'Notificaciones locales programadas por el sistema: llegan aunque NUTRICA esté cerrada.',
};

export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Recordatorios de comidas',
      // eslint-disable-next-line import/namespace -- el enum existe (ver tipos); el plugin no sigue el re-export
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#C7E86A',
    });
  }
}

export async function getPermission(): Promise<PermissionState> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestPermission(): Promise<PermissionState> {
  await ensureChannel(); // en Android 13+ el diálogo aparece recién cuando existe un canal
  const p = await Notifications.requestPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

/** Cancela todo lo programado y vuelve a programar los recordatorios activos. Devuelve cuántos quedaron. */
export async function rescheduleAll(reminders: Reminder[]): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const active = reminders.filter((r) => r.enabled);
  if (active.length === 0) return 0;
  if ((await getPermission()) !== 'granted') return 0;
  await ensureChannel();
  let n = 0;
  for (const r of active) {
    for (const t of weeklyTriggers(r)) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${r.id}-${t.weekday}`,
        content: { title: r.title, body: r.body, data: { reminderId: r.id, url: '/agregar' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, channelId: CHANNEL, ...t },
      });
      n++;
    }
  }
  return n;
}

export async function scheduledCount(): Promise<number> {
  return (await Notifications.getAllScheduledNotificationsAsync()).length;
}

/** Notificación de prueba a los 5 segundos, para verificar permisos y canal en el dispositivo. */
export async function sendTest(): Promise<void> {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'NUTRICA', body: 'Así vas a ver tus recordatorios. ¡Medí tu salud!' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
}
