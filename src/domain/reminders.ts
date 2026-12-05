export type Reminder = {
  id: string;
  kind: 'desayuno' | 'almuerzo' | 'merienda' | 'cena' | 'registro' | 'custom';
  title: string;
  body: string;
  hour: number;
  minute: number;
  /** Días de la semana: 0 = domingo … 6 = sábado. */
  weekdays: number[];
  enabled: boolean;
};

export const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];

export const DEFAULT_REMINDERS: Reminder[] = [
  { id: 'desayuno', kind: 'desayuno', title: 'Desayuno', body: '¿Ya desayunaste? Registralo en NUTRICA.', hour: 8, minute: 30, weekdays: ALL_DAYS, enabled: false },
  { id: 'almuerzo', kind: 'almuerzo', title: 'Almuerzo', body: 'Hora de almorzar: anotá lo que comés.', hour: 13, minute: 0, weekdays: ALL_DAYS, enabled: false },
  { id: 'merienda', kind: 'merienda', title: 'Merienda', body: 'Mate, café o lo que sea: sumalo a tu merienda.', hour: 17, minute: 30, weekdays: ALL_DAYS, enabled: false },
  { id: 'cena', kind: 'cena', title: 'Cena', body: 'Registrá tu cena para cerrar el día.', hour: 21, minute: 0, weekdays: ALL_DAYS, enabled: false },
  { id: 'registro', kind: 'registro', title: 'Repaso del día', body: '¿Te quedó alguna comida sin registrar?', hour: 22, minute: 30, weekdays: ALL_DAYS, enabled: false },
];

export function validateReminder(r: Reminder): string | null {
  if (!Number.isInteger(r.hour) || r.hour < 0 || r.hour > 23) return 'La hora debe estar entre 0 y 23.';
  if (!Number.isInteger(r.minute) || r.minute < 0 || r.minute > 59) return 'Los minutos deben estar entre 0 y 59.';
  if (r.weekdays.length === 0) return 'Elegí al menos un día.';
  if (r.weekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return 'Día inválido.';
  if (!r.title.trim()) return 'El recordatorio necesita un título.';
  return null;
}

/** Disparadores semanales en el formato de expo-notifications (weekday 1 = domingo). */
export function weeklyTriggers(r: Reminder): { weekday: number; hour: number; minute: number }[] {
  return [...new Set(r.weekdays)].sort().map((d) => ({ weekday: d + 1, hour: r.hour, minute: r.minute }));
}

export function formatTime(h: number, m: number): string {
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
