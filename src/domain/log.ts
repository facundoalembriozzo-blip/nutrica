import type { Basis, DataQuality, Food } from './food';
import { sourceLabel } from './food';
import {
  CORE_KEYS,
  type CoreKey,
  type NutrientProfile,
  type ProfileSum,
  scaleProfile,
  sumProfiles,
} from './nutrients';
import { type InputUnit, serializeUnit, toBasisAmount } from './units';

export const MEALS = ['desayuno', 'almuerzo', 'merienda', 'cena', 'snack'] as const;
export type Meal = (typeof MEALS)[number];
export const MEAL_LABEL: Record<Meal, string> = {
  desayuno: 'Desayuno',
  almuerzo: 'Almuerzo',
  merienda: 'Merienda',
  cena: 'Cena',
  snack: 'Snack',
};

/**
 * Registro de consumo. Guarda una COPIA de la composición usada (per100, base, densidad, fuente),
 * para que cambios futuros en las bases de datos no alteren el historial.
 */
export type LogEntry = {
  id: string;
  date: string; // YYYY-MM-DD (America/Argentina/Buenos_Aires)
  meal: Meal;
  createdAt: number;
  foodId: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  basis: Basis;
  per100: NutrientProfile;
  density: number | null;
  quality: DataQuality;
  sourceLabel: string;
  /** Cantidad tal como la ingresó el usuario. */
  quantity: number;
  unit: string; // serializado: 'g' | 'ml' | 'portion:N'
  unitLabel: string;
  /** Cantidad convertida a la unidad base (g o ml), usada para calcular. */
  amount: number;
};

export function entryNutrients(e: Pick<LogEntry, 'per100' | 'amount'>): NutrientProfile {
  return scaleProfile(e.per100, e.amount, 100);
}

export function buildEntry(params: {
  id: string;
  date: string;
  meal: Meal;
  food: Food;
  quantity: number;
  unit: InputUnit;
  unitLabel: string;
  now?: number;
}): LogEntry {
  const { food } = params;
  return {
    id: params.id,
    date: params.date,
    meal: params.meal,
    createdAt: params.now ?? Date.now(),
    foodId: food.id,
    name: food.name,
    brand: food.brand,
    imageUrl: food.imageUrl,
    basis: food.basis,
    per100: { ...food.per100 },
    density: food.density,
    quality: food.quality,
    sourceLabel: sourceLabel(food.source),
    quantity: params.quantity,
    unit: serializeUnit(params.unit),
    unitLabel: params.unitLabel,
    amount: toBasisAmount(food, params.quantity, params.unit),
  };
}

export type DaySummary = {
  sum: ProfileSum;
  byMeal: Record<Meal, { entries: LogEntry[]; sum: ProfileSum }>;
  estimatedCount: number;
};

export function summarizeDay(entries: LogEntry[]): DaySummary {
  const byMeal = Object.fromEntries(MEALS.map((m) => [m, { entries: [] as LogEntry[], sum: sumProfiles([]) }])) as DaySummary['byMeal'];
  for (const e of entries) byMeal[e.meal].entries.push(e);
  for (const m of MEALS) byMeal[m].sum = sumProfiles(byMeal[m].entries.map(entryNutrients));
  return {
    sum: sumProfiles(entries.map(entryNutrients)),
    byMeal,
    estimatedCount: entries.filter((e) => e.quality === 'estimated').length,
  };
}

/** Objetivos diarios: `null` = sin objetivo definido (la app nunca los inventa). */
export type Goals = Record<CoreKey, number | null>;
export const EMPTY_GOALS: Goals = { kcal: null, protein: null, carbs: null, fat: null, fiber: null };

export function progress(value: number, goal: number | null): number | null {
  if (goal === null || !(goal > 0)) return null;
  return value / goal;
}

/** Promedios por día calculados SOLO sobre días con registros reales. */
export function dailyAverages(days: { date: string; entries: LogEntry[] }[]): {
  daysWithData: number;
  averages: Record<CoreKey, number> | null;
} {
  const withData = days.filter((d) => d.entries.length > 0);
  if (withData.length === 0) return { daysWithData: 0, averages: null };
  const acc = Object.fromEntries(CORE_KEYS.map((k) => [k, 0])) as Record<CoreKey, number>;
  for (const d of withData) {
    const s = sumProfiles(d.entries.map(entryNutrients));
    for (const k of CORE_KEYS) acc[k] += s.totals[k];
  }
  for (const k of CORE_KEYS) acc[k] /= withData.length;
  return { daysWithData: withData.length, averages: acc };
}

/** Comida sugerida según la hora de Buenos Aires. */
export function defaultMeal(date = new Date()): Meal {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Argentina/Buenos_Aires', hour: '2-digit', hour12: false }).format(date));
  if (h < 11) return 'desayuno';
  if (h < 16) return 'almuerzo';
  if (h < 19) return 'merienda';
  return 'cena';
}
