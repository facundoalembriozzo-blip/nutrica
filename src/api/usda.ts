import type { Food } from '../domain/food';
import { cleanProfile, type NutrientKey } from '../domain/nutrients';

/**
 * Cliente de USDA FoodData Central (https://fdc.nal.usda.gov). Datos de dominio público (CC0).
 * Se consultan solo Foundation, SR Legacy y FNDDS (alimentos genéricos), por 100 g.
 */
const BASE = 'https://api.nal.usda.gov/fdc/v1';

const NUTRIENT_NUMBERS: Record<string, NutrientKey> = {
  '208': 'kcal', '203': 'protein', '205': 'carbs', '204': 'fat', '291': 'fiber', '269': 'sugars', '606': 'satFat', '307': 'sodium',
};
const NUTRIENT_IDS: Record<number, NutrientKey> = {
  1008: 'kcal', 1003: 'protein', 1005: 'carbs', 1004: 'fat', 1079: 'fiber', 2000: 'sugars', 1258: 'satFat', 1093: 'sodium',
};

/** Diccionario español → inglés para consultar la base (que está en inglés). */
const ES_EN: Record<string, string> = {
  pollo: 'chicken', carne: 'beef', vaca: 'beef', cerdo: 'pork', pescado: 'fish', arroz: 'rice', fideos: 'pasta', pasta: 'pasta',
  pan: 'bread', leche: 'milk', yogur: 'yogurt', queso: 'cheese', huevo: 'egg', manzana: 'apple', banana: 'banana', naranja: 'orange',
  pera: 'pear', uva: 'grapes', frutilla: 'strawberries', tomate: 'tomato', lechuga: 'lettuce', papa: 'potato', batata: 'sweet potato',
  zanahoria: 'carrot', cebolla: 'onion', zapallo: 'squash', calabaza: 'squash', espinaca: 'spinach', acelga: 'chard', brocoli: 'broccoli',
  lentejas: 'lentils', garbanzos: 'chickpeas', porotos: 'beans', avena: 'oats', aceite: 'oil', manteca: 'butter', azucar: 'sugar',
  miel: 'honey', cafe: 'coffee', te: 'tea', jugo: 'juice', atun: 'tuna', salmon: 'salmon', pepino: 'cucumber', morron: 'pepper',
  palta: 'avocado', anana: 'pineapple', durazno: 'peach', ciruela: 'plum', kiwi: 'kiwi', mandarina: 'tangerine', limon: 'lemon',
  nuez: 'walnuts', almendra: 'almonds', mani: 'peanuts', choclo: 'corn', arvejas: 'peas', hongos: 'mushrooms', champiñones: 'mushrooms',
  crudo: 'raw', cocido: 'cooked', hervido: 'boiled', asado: 'roasted', frito: 'fried', horno: 'baked', integral: 'whole wheat',
};

export function translateQuery(q: string): string {
  const norm = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return norm.split(/\s+/).map((w) => ES_EN[w] ?? w).join(' ');
}

export class UsdaError extends Error {
  constructor(message: string, readonly kind: 'rate_limit' | 'network' | 'invalid_key') {
    super(message);
  }
}

type FdcFood = { fdcId: number; description: string; dataType: string; foodNutrients: any[]; foodPortions?: any[] };

export function fdcToFood(f: FdcFood): Food {
  const raw: Partial<Record<NutrientKey, number>> = {};
  for (const n of f.foodNutrients ?? []) {
    const key = NUTRIENT_IDS[n.nutrientId ?? n.nutrient?.id] ?? NUTRIENT_NUMBERS[String(n.nutrientNumber ?? n.nutrient?.number ?? '')];
    const value = n.value ?? n.amount;
    if (key && typeof value === 'number' && raw[key] === undefined) raw[key] = value;
  }
  // Foundation a veces informa energía solo por factores Atwater (2047/2048).
  if (raw.kcal === undefined) {
    const atw = (f.foodNutrients ?? []).find((n) => [2048, 2047].includes(n.nutrientId ?? n.nutrient?.id));
    if (atw && typeof (atw.value ?? atw.amount) === 'number') raw.kcal = atw.value ?? atw.amount;
  }
  const cooked = /cooked|boiled|roasted|baked|fried|grilled|broiled|braised/i.test(f.description);
  const rawState = /\braw\b/i.test(f.description);
  return {
    id: `fdc:${f.fdcId}`,
    name: f.description,
    brand: null,
    imageUrl: null,
    basis: 'g',
    per100: cleanProfile(raw),
    density: null,
    portions: [],
    quality: 'generic',
    source: { db: 'usda', fdcId: f.fdcId, dataset: f.dataType, description: f.description },
    state: cooked ? 'cocido' : rawState ? 'crudo' : null,
    note: 'Descripción original de USDA (en inglés).',
    category: null,
    barcode: null,
  };
}

export async function searchUsda(query: string, apiKey: string, pageSize = 15): Promise<Food[]> {
  const q = translateQuery(query.trim());
  if (q.length < 2) return [];
  // encodeURIComponent (no URLSearchParams): USDA no interpreta "+" como espacio.
  const qs = Object.entries({ api_key: apiKey, query: q, pageSize: String(pageSize), dataType: 'Foundation,SR Legacy,Survey (FNDDS)' })
    .map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/\(/g, '%28').replace(/\)/g, '%29')}`)
    .join('&');
  let res: Response;
  try {
    res = await fetch(`${BASE}/foods/search?${qs}`, { headers: { Accept: 'application/json' } });
  } catch {
    throw new UsdaError('Sin conexión con USDA.', 'network');
  }
  if (res.status === 429) throw new UsdaError('USDA alcanzó el límite de consultas de la clave pública. Cargá tu clave gratuita en Perfil.', 'rate_limit');
  if (res.status === 403) throw new UsdaError('La clave de USDA no es válida.', 'invalid_key');
  if (!res.ok) throw new UsdaError(`USDA respondió ${res.status}`, 'network');
  const json = await res.json();
  return (json.foods ?? []).map(fdcToFood).filter((f: Food) => f.per100.kcal !== null || f.per100.protein !== null);
}
