import { fetchProductByBarcode, OffError, searchProducts } from '../api/openFoodFacts';
import { searchUsda, UsdaError } from '../api/usda';
import { USDA_DEFAULT_KEY } from '../config';
import type { Db } from '../data/db/types';
import { cacheGet, cachePut, getFood, getSetting, saveFood, searchLocalFoods } from '../data/repo';
import { normalize, searchSeed } from '../data/seed';
import type { Food } from '../domain/food';

const DAY = 24 * 3600 * 1000;

export type SearchSection = { key: 'mine' | 'generic' | 'products' | 'usda'; title: string; foods: Food[]; error?: string };

/** Resultado local inmediato (funciona sin conexión): alimentos propios, recetas y base genérica. */
export async function searchOffline(db: Db, query: string): Promise<SearchSection[]> {
  const mine = await searchLocalFoods(db, query, 20);
  return [
    { key: 'mine', title: 'Tus alimentos y recetas', foods: mine.filter((f) => f.source.db === 'user' || f.source.db === 'recipe') },
    { key: 'generic', title: 'Alimentos genéricos (USDA)', foods: searchSeed(query) },
  ];
}

/** Productos envasados de Open Food Facts (con caché de 24 h para no repetir consultas). */
export async function searchOnlineProducts(db: Db, query: string): Promise<SearchSection> {
  const key = `off:search:${normalize(query)}`;
  const cached = await cacheGet<Food[]>(db, key, DAY);
  if (cached) return { key: 'products', title: 'Productos y marcas (Open Food Facts)', foods: cached };
  try {
    const foods = await searchProducts(query);
    await cachePut(db, key, foods);
    return { key: 'products', title: 'Productos y marcas (Open Food Facts)', foods };
  } catch (e) {
    const stale = await cacheGet<Food[]>(db, key, 365 * DAY);
    return {
      key: 'products',
      title: 'Productos y marcas (Open Food Facts)',
      foods: stale ?? [],
      error: e instanceof OffError ? e.message : 'No se pudo buscar productos.',
    };
  }
}

export async function searchOnlineUsda(db: Db, query: string): Promise<SearchSection> {
  const key = `usda:search:${normalize(query)}`;
  const cached = await cacheGet<Food[]>(db, key, 7 * DAY);
  if (cached) return { key: 'usda', title: 'Más alimentos genéricos (USDA, en inglés)', foods: cached };
  const apiKey = (await getSetting<string>(db, 'usdaKey', '')) || USDA_DEFAULT_KEY;
  try {
    const foods = await searchUsda(query, apiKey);
    await cachePut(db, key, foods);
    return { key: 'usda', title: 'Más alimentos genéricos (USDA, en inglés)', foods };
  } catch (e) {
    return { key: 'usda', title: 'Más alimentos genéricos (USDA, en inglés)', foods: [], error: e instanceof UsdaError ? e.message : 'USDA no disponible.' };
  }
}

/**
 * Busca un producto por código de barras en Open Food Facts (API real).
 * Si no hay conexión, usa la última copia guardada de ese producto, si existe.
 */
export async function lookupBarcode(db: Db, code: string): Promise<{ food: Food; fromCache: boolean }> {
  const id = `off:${code}`;
  try {
    const food = await fetchProductByBarcode(code);
    await saveFood(db, food, 'cache');
    return { food, fromCache: false };
  } catch (e) {
    if (e instanceof OffError && e.kind === 'network') {
      const cached = await getFood(db, id);
      if (cached) return { food: cached, fromCache: true };
    }
    throw e;
  }
}

/** Guarda en caché local un alimento externo para poder volver a usarlo sin conexión. */
export async function rememberFood(db: Db, food: Food): Promise<void> {
  if (food.source.db === 'off' || (food.source.db === 'usda' && !(await getFood(db, food.id)))) {
    await saveFood(db, food, 'cache');
  }
}
