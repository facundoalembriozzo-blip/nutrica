import type { Db } from '../data/db/types';
import { DEFAULT_REMINDERS, type Reminder } from '../domain/reminders';

export async function listReminders(db: Db): Promise<Reminder[]> {
  const rows = await db.all<{ data: string }>('SELECT data FROM reminders');
  const stored = rows.map((r) => JSON.parse(r.data) as Reminder);
  const byId = new Map(stored.map((r) => [r.id, r]));
  const defaults = DEFAULT_REMINDERS.map((d) => byId.get(d.id) ?? d);
  const custom = stored.filter((r) => r.kind === 'custom');
  return [...defaults, ...custom];
}

export async function saveReminder(db: Db, r: Reminder): Promise<void> {
  await db.run('INSERT OR REPLACE INTO reminders (id, data) VALUES (?, ?)', [r.id, JSON.stringify(r)]);
}

export async function deleteReminder(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM reminders WHERE id = ?', [id]);
}
