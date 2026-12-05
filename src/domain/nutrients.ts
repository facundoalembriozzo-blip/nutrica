/**
 * Motor nutricional central de NUTRICA.
 *
 * Principios:
 * - Cada alimento tiene su composición por una cantidad de referencia (100 g o 100 ml).
 * - Nutriente consumido = nutriente por referencia × cantidad consumida / referencia.
 * - Los cálculos internos no se redondean; solo se redondea al presentar.
 * - Un nutriente desconocido es `null`, nunca 0. Las sumas informan cuántos datos faltan.
 */

export const NUTRIENT_KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugars', 'satFat', 'sodium'] as const;
export type NutrientKey = (typeof NUTRIENT_KEYS)[number];

/** Macros principales que se muestran en toda la app y tienen objetivos. */
export const CORE_KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fiber'] as const;
export type CoreKey = (typeof CORE_KEYS)[number];

/** Valor de un nutriente: número o `null` cuando el dato no existe en la fuente. */
export type NutrientValue = number | null;
export type NutrientProfile = Record<NutrientKey, NutrientValue>;

export const NUTRIENT_META: Record<NutrientKey, { label: string; short: string; unit: 'kcal' | 'g' | 'mg'; decimals: number }> = {
  kcal: { label: 'Energía', short: 'Kcal', unit: 'kcal', decimals: 0 },
  protein: { label: 'Proteínas', short: 'Prot', unit: 'g', decimals: 1 },
  carbs: { label: 'Carbohidratos', short: 'Carb', unit: 'g', decimals: 1 },
  fat: { label: 'Grasas', short: 'Grasa', unit: 'g', decimals: 1 },
  fiber: { label: 'Fibra', short: 'Fibra', unit: 'g', decimals: 1 },
  sugars: { label: 'Azúcares', short: 'Azúc', unit: 'g', decimals: 1 },
  satFat: { label: 'Grasas saturadas', short: 'Sat', unit: 'g', decimals: 1 },
  sodium: { label: 'Sodio', short: 'Na', unit: 'mg', decimals: 0 },
};

export function emptyProfile(): NutrientProfile {
  return { kcal: null, protein: null, carbs: null, fat: null, fiber: null, sugars: null, satFat: null, sodium: null };
}

export function zeroProfile(): NutrientProfile {
  return { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugars: 0, satFat: 0, sodium: 0 };
}

/** Normaliza datos externos: solo acepta números finitos ≥ 0; todo lo demás es dato faltante. */
export function cleanProfile(input: Partial<Record<NutrientKey, unknown>>): NutrientProfile {
  const out = emptyProfile();
  for (const k of NUTRIENT_KEYS) {
    const v = input[k];
    const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
    out[k] = typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null;
  }
  return out;
}

/**
 * Escala un perfil expresado por `referenceAmount` (normalmente 100) a la cantidad consumida.
 * Ejemplo: 200 kcal/100 g × 150 g → 300 kcal.
 */
export function scaleProfile(per: NutrientProfile, amount: number, referenceAmount = 100): NutrientProfile {
  if (!Number.isFinite(amount) || amount < 0) throw new RangeError('La cantidad debe ser un número ≥ 0');
  if (!(referenceAmount > 0)) throw new RangeError('La cantidad de referencia debe ser > 0');
  const factor = amount / referenceAmount;
  const out = emptyProfile();
  for (const k of NUTRIENT_KEYS) {
    const v = per[k];
    out[k] = v === null ? null : v * factor;
  }
  return out;
}

/** Resultado de sumar varios perfiles: totales conocidos + cuántos aportes no informaron cada nutriente. */
export type ProfileSum = {
  totals: Record<NutrientKey, number>;
  /** Cantidad de elementos que no tenían el dato. Si es > 0, el total es un mínimo, no un valor completo. */
  missing: Record<NutrientKey, number>;
  count: number;
};

export function sumProfiles(profiles: NutrientProfile[]): ProfileSum {
  const totals = zeroProfile() as Record<NutrientKey, number>;
  const missing = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])) as Record<NutrientKey, number>;
  for (const p of profiles) {
    for (const k of NUTRIENT_KEYS) {
      const v = p[k];
      if (v === null) missing[k] += 1;
      else totals[k] += v;
    }
  }
  return { totals, missing, count: profiles.length };
}

/** Convierte una suma en perfil: un nutriente sin ningún dato conocido queda `null` en vez de 0. */
export function sumToProfile(sum: ProfileSum): NutrientProfile {
  const out = emptyProfile();
  for (const k of NUTRIENT_KEYS) {
    out[k] = sum.count > 0 && sum.missing[k] === sum.count ? null : sum.totals[k];
  }
  return out;
}

/** Redondeo de presentación (solo para mostrar). */
export function roundFor(key: NutrientKey, value: number): number {
  const d = NUTRIENT_META[key].decimals;
  const f = 10 ** d;
  return Math.round((value + Number.EPSILON) * f) / f;
}

const nf0 = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/** Formatea un valor para mostrar. `null` → "s/d" (sin dato). */
export function formatNutrient(key: NutrientKey, value: NutrientValue, withUnit = true): string {
  if (value === null) return 's/d';
  const r = roundFor(key, value);
  const txt = NUTRIENT_META[key].decimals === 0 ? nf0.format(r) : nf1.format(r);
  return withUnit ? `${txt} ${NUTRIENT_META[key].unit}` : txt;
}

export function formatNumber(value: number, decimals = 0): string {
  return (decimals === 0 ? nf0 : nf1).format(value);
}

/**
 * Valida que la energía declarada sea coherente con los macros (Atwater 4/4/9).
 * Devuelve la diferencia relativa o null si faltan datos. Se usa para advertir, nunca para corregir.
 */
export function energyConsistency(p: NutrientProfile): number | null {
  if (p.kcal === null || p.protein === null || p.carbs === null || p.fat === null) return null;
  const est = p.protein * 4 + p.carbs * 4 + p.fat * 9;
  if (p.kcal === 0 && est === 0) return 0;
  return Math.abs(est - p.kcal) / Math.max(p.kcal, est);
}

/** kJ → kcal (conversión exacta, no una estimación). */
export function kjToKcal(kj: number): number {
  return kj / 4.184;
}
