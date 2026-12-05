import type { Food, Portion } from '../domain/food';
import { cleanProfile, kjToKcal, type NutrientProfile } from '../domain/nutrients';
import { APP_USER_AGENT, IS_WEB } from '../config';

/**
 * Cliente de Open Food Facts (https://world.openfoodfacts.org) — base colaborativa y abierta.
 * Licencia de la base: ODbL 1.0; imágenes: CC BY-SA. Requiere atribución (se muestra en cada ficha
 * y en Perfil → Fuentes). Sin clave de API. Límites publicados: ~100 lecturas de producto/min
 * y ~10 búsquedas/min por usuario → la app usa debounce y caché.
 */
const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product/';
const SEARCH_URL = 'https://search.openfoodfacts.org/search';
const FIELDS = [
  'code', 'product_name', 'product_name_es', 'generic_name_es', 'brands', 'brands_tags', 'nutriments', 'nutrition_data_per',
  'serving_size', 'serving_quantity', 'serving_quantity_unit', 'quantity', 'product_quantity_unit', 'image_front_url',
  'image_front_small_url', 'image_url', 'countries_tags', 'last_modified_t', 'categories_tags',
].join(',');

export class OffError extends Error {
  constructor(message: string, readonly kind: 'not_found' | 'network' | 'invalid' | 'no_nutrition') {
    super(message);
  }
}

type OffProduct = Record<string, any>;

function headers(): Record<string, string> {
  // En navegadores no se puede fijar User-Agent y los encabezados extra fuerzan CORS preflight.
  return IS_WEB ? { Accept: 'application/json' } : { 'User-Agent': APP_USER_AGENT, Accept: 'application/json' };
}

function num(v: unknown): number | null {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

/** Extrae la composición por 100 g/ml. Nunca completa nutrientes faltantes. */
export function offNutrients(n: Record<string, unknown> | undefined): NutrientProfile {
  const g = (k: string) => (n ? num(n[`${k}_100g`]) : null);
  let kcal = g('energy-kcal');
  if (kcal === null) {
    const kj = g('energy-kj') ?? (n && n['energy_100g'] !== undefined && n['energy_unit'] === 'kJ' ? num(n['energy_100g']) : null);
    if (kj !== null) kcal = kjToKcal(kj);
  }
  // OFF guarda sodio y sal en gramos; la app usa sodio en mg.
  let sodiumG = g('sodium');
  if (sodiumG === null) {
    const salt = g('salt');
    if (salt !== null) sodiumG = salt / 2.5; // relación estequiométrica estándar sal → sodio
  }
  return cleanProfile({
    kcal,
    protein: g('proteins'),
    carbs: g('carbohydrates'),
    fat: g('fat'),
    fiber: g('fiber'),
    sugars: g('sugars'),
    satFat: g('saturated-fat'),
    sodium: sodiumG === null ? null : sodiumG * 1000,
  });
}

function hasAnyCore(p: NutrientProfile): boolean {
  return p.kcal !== null || p.protein !== null || p.carbs !== null || p.fat !== null;
}

function cleanBrand(p: OffProduct): string | null {
  const raw: string | undefined = Array.isArray(p.brands) ? p.brands.join(', ') : p.brands;
  if (!raw) return null;
  return raw.split(',').map((b: string) => b.replace(/^xx:/, '').trim()).filter(Boolean).slice(0, 2).join(', ') || null;
}

/** Convierte un producto de OFF a Food, o null si no tiene datos nutricionales utilizables. */
export function offToFood(p: OffProduct): Food | null {
  const code = String(p.code ?? '').trim();
  if (!code) return null;
  const per100 = offNutrients(p.nutriments);
  if (!hasAnyCore(per100)) return null;
  const per = String(p.nutrition_data_per ?? '100g');
  const unit = String(p.serving_quantity_unit ?? p.product_quantity_unit ?? '').toLowerCase();
  // OFF expresa líquidos "por 100 ml" usando las mismas claves *_100g.
  const basis: Food['basis'] = per === '100ml' || unit === 'ml' || unit === 'l' || unit === 'cl' ? 'ml' : 'g';
  const portions: Portion[] = [];
  const sq = num(p.serving_quantity);
  if (sq && sq > 0 && (!unit || (basis === 'g' ? unit === 'g' : unit === 'ml'))) {
    portions.push({ label: `1 porción (${p.serving_size ?? `${sq} ${basis}`})`, amount: sq });
  }
  const name = String(p.product_name_es || p.product_name || p.generic_name_es || '').trim() || `Producto ${code}`;
  return {
    id: `off:${code}`,
    name,
    brand: cleanBrand(p),
    imageUrl: p.image_front_url || p.image_front_small_url || p.image_url || null,
    basis,
    per100,
    density: null, // OFF no informa densidad: no se convierte entre g y ml
    portions,
    quality: 'verified',
    source: { db: 'off', code, url: `https://world.openfoodfacts.org/product/${code}`, lastModified: num(p.last_modified_t) },
    state: 'listo',
    note:
      per100.fiber === null
        ? 'El rótulo cargado en Open Food Facts no informa fibra.'
        : null,
    category: null,
    barcode: code,
  };
}

export function isValidBarcode(code: string): boolean {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  // Dígito verificador GTIN (EAN-8, UPC-A, EAN-13, GTIN-14)
  const digits = code.split('').map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

async function getJson(url: string, timeoutMs = 12000): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: headers(), signal: ctrl.signal });
    if (res.status === 404) return { status: 0, __notFound: true };
    if (!res.ok) throw new OffError(`Open Food Facts respondió ${res.status}`, 'network');
    return await res.json();
  } catch (e) {
    if (e instanceof OffError) throw e;
    throw new OffError('No se pudo conectar con Open Food Facts. Revisá tu conexión.', 'network');
  } finally {
    clearTimeout(t);
  }
}

/** Consulta un producto real por código de barras. */
export async function fetchProductByBarcode(code: string): Promise<Food> {
  const clean = code.replace(/\D/g, '');
  if (!isValidBarcode(clean)) throw new OffError('El código leído no es un código de barras de producto válido.', 'invalid');
  const json = await getJson(`${PRODUCT_URL}${clean}.json?fields=${FIELDS}`);
  if (json.__notFound || json.status === 0 || !json.product) {
    throw new OffError('Este producto todavía no está en Open Food Facts.', 'not_found');
  }
  const food = offToFood({ code: clean, ...json.product });
  if (!food) throw new OffError('El producto existe pero no tiene información nutricional cargada.', 'no_nutrition');
  return food;
}

/** Búsqueda por nombre o marca. Prioriza productos vendidos en Argentina. */
export async function searchProducts(query: string, pageSize = 24): Promise<Food[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const params = new URLSearchParams({ q, page_size: String(pageSize), langs: 'es', fields: FIELDS });
  const json = await getJson(`${SEARCH_URL}?${params.toString()}`);
  const hits: OffProduct[] = json.hits ?? [];
  const foods = hits.map(offToFood).filter((f): f is Food => f !== null);
  const ar = new Set(hits.filter((h) => (h.countries_tags ?? []).includes('en:argentina')).map((h) => `off:${h.code}`));
  return foods.sort((a, b) => Number(ar.has(b.id)) - Number(ar.has(a.id)));
}
