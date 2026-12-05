import type { CoreKey } from './nutrients';

/** Límites de plausibilidad para detectar errores de tipeo (no son recomendaciones). */
export const GOAL_LIMITS: Record<CoreKey, number> = { kcal: 10000, protein: 500, carbs: 1000, fat: 400, fiber: 150 };

export function parseGoal(raw: string, key: CoreKey): { value: number | null; error: string | null } {
  const t = raw.trim().replace(',', '.');
  if (t === '') return { value: null, error: null };
  const n = Number(t);
  if (!Number.isFinite(n) || n <= 0) return { value: null, error: 'Ingresá un número mayor a 0 o dejalo vacío.' };
  if (n > GOAL_LIMITS[key]) return { value: null, error: `El valor parece demasiado alto (máx. ${GOAL_LIMITS[key]}).` };
  return { value: n, error: null };
}

