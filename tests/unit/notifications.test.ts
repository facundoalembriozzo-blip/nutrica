import { DEFAULT_REMINDERS, validateReminder, weeklyTriggers } from '../../src/domain/reminders';

const scheduled: any[] = [];
jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { WEEKLY: 'weekly', TIME_INTERVAL: 'timeInterval' },
  AndroidImportance: { HIGH: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => { scheduled.length = 0; }),
  scheduleNotificationAsync: jest.fn(async (req: any) => { scheduled.push(req); return req.identifier ?? 'x'; }),
  getAllScheduledNotificationsAsync: jest.fn(async () => scheduled),
}));

import { rescheduleAll, scheduledCount } from '../../src/services/notifications';

describe('recordatorios', () => {
  test('validación de horarios y días', () => {
    expect(validateReminder({ ...DEFAULT_REMINDERS[0], hour: 24 })).toBeTruthy();
    expect(validateReminder({ ...DEFAULT_REMINDERS[0], minute: 60 })).toBeTruthy();
    expect(validateReminder({ ...DEFAULT_REMINDERS[0], weekdays: [] })).toBeTruthy();
    expect(validateReminder(DEFAULT_REMINDERS[0])).toBeNull();
  });

  test('los días se convierten al formato del sistema (1 = domingo)', () => {
    expect(weeklyTriggers({ ...DEFAULT_REMINDERS[0], weekdays: [0, 1, 6], hour: 8, minute: 30 })).toEqual([
      { weekday: 1, hour: 8, minute: 30 },
      { weekday: 2, hour: 8, minute: 30 },
      { weekday: 7, hour: 8, minute: 30 },
    ]);
  });

  test('programa notificaciones locales semanales solo para los recordatorios activos', async () => {
    const list = DEFAULT_REMINDERS.map((r) => ({ ...r, enabled: r.id === 'almuerzo' || r.id === 'cena' }));
    const n = await rescheduleAll(list);
    expect(n).toBe(14); // 2 recordatorios × 7 días
    expect(await scheduledCount()).toBe(14);
    expect(scheduled[0].trigger).toMatchObject({ type: 'weekly', hour: 13, minute: 0, channelId: 'recordatorios' });
    expect(scheduled[0].content.title).toBe('Almuerzo');
  });

  test('desactivar todos cancela lo programado', async () => {
    await rescheduleAll(DEFAULT_REMINDERS.map((r) => ({ ...r, enabled: false })));
    expect(await scheduledCount()).toBe(0);
  });
});
