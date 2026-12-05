import type { Food } from '../domain/food';
import { cleanProfile } from '../domain/nutrients';
import data from './seed/generic-foods.json';

type SeedRow = (typeof data.foods)[number];

function toFood(r: SeedRow): Food {
  return {
    id: r.key,
    name: r.name,
    brand: null,
    imageUrl: null, // no se usan fotos genéricas que puedan no corresponder al alimento
    basis: 'g',
    per100: cleanProfile(r.per100 as Record<string, unknown>),
    density: r.density ? r.density.gPerMl : null,
    portions: r.portions.map((p) => ({ label: p.label as string, amount: p.grams })),
    quality: r.match === 'exact' ? 'generic' : 'estimated',
    source: { db: 'usda', fdcId: r.source.fdcId, dataset: r.source.dataset, description: r.source.description },
    state: r.state as Food['state'],
    note: r.note,
    category: r.category,
    barcode: null,
  };
}

export const SEED_FOODS: Food[] = data.foods.map(toFood);
const BY_ID = new Map(SEED_FOODS.map((f) => [f.id, f]));
const ALIASES = new Map(data.foods.map((r) => [r.key, r.aliases]));

export function seedFoodById(id: string): Food | null {
  return BY_ID.get(id) ?? null;
}

export function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
}

/** Búsqueda local (sin conexión) sobre la base genérica, con alias argentinos y sin acentos. */
export function searchSeed(query: string, limit = 25): Food[] {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(' ');
  const scored: { f: Food; score: number }[] = [];
  for (const f of SEED_FOODS) {
    const name = normalize(f.name);
    const aliases = (ALIASES.get(f.id) ?? []).map(normalize);
    let score = 0;
    if (aliases.includes(q)) score += 100;
    if (name.startsWith(q)) score += 60;
    if (aliases.some((a) => a.startsWith(q))) score += 40;
    if (words.every((w) => name.includes(w) || aliases.some((a) => a.includes(w)))) score += 20;
    if (score > 0) {
      if (f.quality === 'generic') score += 2;
      scored.push({ f, score });
    }
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.f);
}
