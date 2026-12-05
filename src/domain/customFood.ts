import type { Basis, Food } from './food';
import { CORE_KEYS, type CoreKey, emptyProfile, NUTRIENT_META } from './nutrients';

export type CustomFoodInput = {
  name: string;
  brand: string;
  basis: Basis;
  /** Cantidad a la que corresponden los valores ingresados (p. ej. 30 g de una porción del rótulo). */
  reference: string;
  values: Record<CoreKey, string>;
  imageUrl: string | null;
  barcode: string | null;
};

export type CustomFoodResult = { ok: true; food: Food } | { ok: false; errors: Partial<Record<CoreKey | 'name' | 'reference', string>> };

function parseNum(s: string): number | null | 'invalid' {
  const t = s.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : 'invalid';
}

/** Valida y normaliza un alimento propio a "por 100 g/ml". Campos vacíos = sin dato (no cero). */
export function buildCustomFood(id: string, input: CustomFoodInput): CustomFoodResult {
  const errors: Partial<Record<CoreKey | 'name' | 'reference', string>> = {};
  if (!input.name.trim()) errors.name = 'Poné un nombre.';
  const ref = parseNum(input.reference);
  if (ref === null || ref === 'invalid' || ref <= 0) errors.reference = 'Indicá una cantidad de referencia mayor a 0.';
  const per100 = emptyProfile();
  for (const k of CORE_KEYS) {
    const v = parseNum(input.values[k]);
    if (v === 'invalid') errors[k] = 'Número inválido.';
    else if (v !== null && typeof ref === 'number' && ref > 0) per100[k] = (v * 100) / ref;
  }
  if (!errors.reference && typeof ref === 'number' && per100.kcal === null && per100.protein === null && per100.carbs === null && per100.fat === null) {
    errors.kcal = 'Cargá al menos energía o algún macronutriente.';
  }
  if (typeof ref === 'number') {
    for (const k of ['protein', 'carbs', 'fat', 'fiber'] as const) {
      const v = parseNum(input.values[k]);
      if (typeof v === 'number' && v > ref) errors[k] = `No puede superar la cantidad de referencia (${ref} ${input.basis}).`;
    }
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    food: {
      id,
      name: input.name.trim(),
      brand: input.brand.trim() || null,
      imageUrl: input.imageUrl,
      basis: input.basis,
      per100,
      density: null,
      portions: typeof ref === 'number' && ref !== 100 ? [{ label: `1 porción (${ref} ${input.basis})`, amount: ref }] : [],
      quality: 'user',
      source: { db: 'user' },
      state: null,
      note: CORE_KEYS.some((k) => per100[k] === null)
        ? `Sin dato de: ${CORE_KEYS.filter((k) => per100[k] === null).map((k) => NUTRIENT_META[k].label.toLowerCase()).join(', ')}.`
        : null,
      category: 'Mis alimentos',
      barcode: input.barcode,
    },
  };
}
