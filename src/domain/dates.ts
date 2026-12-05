/** Fechas de calendario en la zona horaria de la app (America/Argentina/Buenos_Aires por defecto). */
export const DEFAULT_TZ = 'America/Argentina/Buenos_Aires';

/** Clave de día `YYYY-MM-DD` en la zona horaria indicada. */
export function dayKey(date: Date = new Date(), timeZone = DEFAULT_TZ): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Suma días a una clave de día (aritmética de calendario pura, sin husos). */
export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function parseKey(key: string): { y: number; m: number; d: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
}

/** 0 = domingo … 6 = sábado. */
export function weekdayOf(key: string): number {
  const { y, m, d } = parseKey(key);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Lunes de la semana de `key`. */
export function startOfWeek(key: string): string {
  const wd = weekdayOf(key);
  return addDays(key, wd === 0 ? -6 : 1 - wd);
}

export function daysBetween(from: string, to: string): number {
  const a = parseKey(from);
  const b = parseKey(to);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
}

export function rangeKeys(from: string, to: string): string[] {
  const n = daysBetween(from, to);
  return Array.from({ length: n + 1 }, (_, i) => addDays(from, i));
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const WEEKDAY_SHORT = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export function monthName(m: number): string {
  return MONTHS[m - 1];
}

/** "jueves 5 de diciembre" */
export function longDate(key: string): string {
  const { m, d } = parseKey(key);
  return `${WEEKDAYS[weekdayOf(key)]} ${d} de ${MONTHS[m - 1]}`;
}

/** "5 dic" */
export function shortDate(key: string): string {
  const { m, d } = parseKey(key);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

export function relativeDayLabel(key: string, today: string): string {
  const diff = daysBetween(today, key);
  if (diff === 0) return 'Hoy';
  if (diff === -1) return 'Ayer';
  if (diff === 1) return 'Mañana';
  return longDate(key);
}

/** Saludo según la hora local de Buenos Aires. */
export function greetingFor(date: Date = new Date(), timeZone = DEFAULT_TZ): string {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hour12: false }).format(date));
  if (h >= 5 && h < 13) return 'Buen día';
  if (h >= 13 && h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}
