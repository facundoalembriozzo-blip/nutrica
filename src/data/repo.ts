import type { Food } from '../domain/food';
import type { Goals, LogEntry, Meal } from '../domain/log';
import { EMPTY_GOALS } from '../domain/log';
import type { RecipeInput } from '../domain/recipe';
import type { Db } from './db/types';
import { seedFoodById } from './seed';

export function newId(): string {
  const r = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${r}`;
}

// ── Alimentos ──────────────────────────────────────────────────────────────

export type FoodOrigin = 'user' | 'recipe' | 'cache';

export async function saveFood(db: Db, food: Food, origin: FoodOrigin): Promise<void> {
  await db.run(
    `INSERT INTO foods (id, name, brand, data, origin, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, brand = excluded.brand, data = excluded.data,
       origin = CASE WHEN foods.origin = 'cache' THEN excluded.origin ELSE foods.origin END, updated_at = excluded.updated_at`,
    [food.id, food.name, food.brand, JSON.stringify(food), origin, Date.now()],
  );
}

export async function getFood(db: Db, id: string): Promise<Food | null> {
  const seed = seedFoodById(id);
  if (seed) return seed;
  const row = await db.first<{ data: string }>('SELECT data FROM foods WHERE id = ?', [id]);
  return row ? (JSON.parse(row.data) as Food) : null;
}

export async function listFoods(db: Db, origin: FoodOrigin): Promise<Food[]> {
  const rows = await db.all<{ data: string }>('SELECT data FROM foods WHERE origin = ? ORDER BY name COLLATE NOCASE', [origin]);
  return rows.map((r) => JSON.parse(r.data) as Food);
}

export async function searchLocalFoods(db: Db, q: string, limit = 30): Promise<Food[]> {
  const like = `%${q.replace(/[%_]/g, '')}%`;
  const rows = await db.all<{ data: string }>(
    `SELECT data FROM foods WHERE name LIKE ? OR brand LIKE ?
     ORDER BY CASE origin WHEN 'user' THEN 0 WHEN 'recipe' THEN 1 ELSE 2 END, updated_at DESC LIMIT ?`,
    [like, like, limit],
  );
  return rows.map((r) => JSON.parse(r.data) as Food);
}

export async function deleteFood(db: Db, id: string): Promise<void> {
  await db.transaction(async () => {
    await db.run('DELETE FROM foods WHERE id = ?', [id]);
    await db.run('DELETE FROM favorites WHERE food_id = ?', [id]);
    await db.run('DELETE FROM recents WHERE food_id = ?', [id]);
  });
}

// ── Registros ──────────────────────────────────────────────────────────────

export async function addEntry(db: Db, e: LogEntry): Promise<void> {
  await db.transaction(async () => {
    await db.run('INSERT INTO entries (id, date, meal, created_at, food_id, data) VALUES (?, ?, ?, ?, ?, ?)', [
      e.id, e.date, e.meal, e.createdAt, e.foodId, JSON.stringify(e),
    ]);
    if (e.foodId) {
      await db.run(
        `INSERT INTO recents (food_id, used_at, uses) VALUES (?, ?, 1)
         ON CONFLICT(food_id) DO UPDATE SET used_at = excluded.used_at, uses = recents.uses + 1`,
        [e.foodId, Date.now()],
      );
    }
  });
}

export async function updateEntry(db: Db, e: LogEntry): Promise<void> {
  await db.run('UPDATE entries SET date = ?, meal = ?, data = ? WHERE id = ?', [e.date, e.meal, JSON.stringify(e), e.id]);
}

export async function deleteEntry(db: Db, id: string): Promise<void> {
  await db.run('DELETE FROM entries WHERE id = ?', [id]);
}

export async function getEntry(db: Db, id: string): Promise<LogEntry | null> {
  const row = await db.first<{ data: string }>('SELECT data FROM entries WHERE id = ?', [id]);
  return row ? (JSON.parse(row.data) as LogEntry) : null;
}

/** Duplica un registro (por defecto, en el mismo día y comida) conservando su copia nutricional. */
export async function duplicateEntry(db: Db, id: string, target?: { date?: string; meal?: Meal }): Promise<LogEntry | null> {
  const e = await getEntry(db, id);
  if (!e) return null;
  const copy: LogEntry = { ...e, id: newId(), createdAt: Date.now(), date: target?.date ?? e.date, meal: target?.meal ?? e.meal };
  await addEntry(db, copy);
  return copy;
}

export async function entriesForDate(db: Db, date: string): Promise<LogEntry[]> {
  const rows = await db.all<{ data: string }>('SELECT data FROM entries WHERE date = ? ORDER BY created_at', [date]);
  return rows.map((r) => JSON.parse(r.data) as LogEntry);
}

export async function entriesBetween(db: Db, from: string, to: string): Promise<LogEntry[]> {
  const rows = await db.all<{ data: string }>('SELECT data FROM entries WHERE date >= ? AND date <= ? ORDER BY date, created_at', [from, to]);
  return rows.map((r) => JSON.parse(r.data) as LogEntry);
}

export async function datesWithEntries(db: Db, from: string, to: string): Promise<Set<string>> {
  const rows = await db.all<{ date: string }>('SELECT DISTINCT date FROM entries WHERE date >= ? AND date <= ?', [from, to]);
  return new Set(rows.map((r) => r.date));
}

// ── Favoritos y recientes ──────────────────────────────────────────────────

export async function isFavorite(db: Db, foodId: string): Promise<boolean> {
  return (await db.first('SELECT food_id FROM favorites WHERE food_id = ?', [foodId])) !== null;
}

export async function setFavorite(db: Db, food: Food, fav: boolean): Promise<void> {
  if (fav) {
    if (!seedFoodById(food.id)) await saveFood(db, food, 'cache');
    await db.run('INSERT OR REPLACE INTO favorites (food_id, created_at) VALUES (?, ?)', [food.id, Date.now()]);
  } else {
    await db.run('DELETE FROM favorites WHERE food_id = ?', [food.id]);
  }
}

async function foodsByIds(db: Db, ids: string[]): Promise<Food[]> {
  const out: Food[] = [];
  for (const id of ids) {
    const f = await getFood(db, id);
    if (f) out.push(f);
  }
  return out;
}

export async function listFavorites(db: Db): Promise<Food[]> {
  const rows = await db.all<{ food_id: string }>('SELECT food_id FROM favorites ORDER BY created_at DESC');
  return foodsByIds(db, rows.map((r) => r.food_id));
}

export async function listRecents(db: Db, limit = 20): Promise<Food[]> {
  const rows = await db.all<{ food_id: string }>('SELECT food_id FROM recents ORDER BY used_at DESC LIMIT ?', [limit]);
  return foodsByIds(db, rows.map((r) => r.food_id));
}

// ── Recetas ────────────────────────────────────────────────────────────────

export type StoredRecipe = { id: string; input: RecipeInput; updatedAt: number };

export async function saveRecipe(db: Db, id: string, input: RecipeInput, food: Food): Promise<void> {
  await db.transaction(async () => {
    await db.run(
      `INSERT INTO recipes (id, name, data, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, data = excluded.data, updated_at = excluded.updated_at`,
      [id, input.name, JSON.stringify(input), Date.now()],
    );
    await saveFood(db, food, 'recipe');
  });
}

export async function getRecipe(db: Db, id: string): Promise<StoredRecipe | null> {
  const r = await db.first<{ id: string; data: string; updated_at: number }>('SELECT * FROM recipes WHERE id = ?', [id]);
  return r ? { id: r.id, input: JSON.parse(r.data) as RecipeInput, updatedAt: r.updated_at } : null;
}

export async function listRecipes(db: Db): Promise<StoredRecipe[]> {
  const rows = await db.all<{ id: string; data: string; updated_at: number }>('SELECT * FROM recipes ORDER BY updated_at DESC');
  return rows.map((r) => ({ id: r.id, input: JSON.parse(r.data) as RecipeInput, updatedAt: r.updated_at }));
}

export async function deleteRecipe(db: Db, id: string): Promise<void> {
  await db.transaction(async () => {
    await db.run('DELETE FROM recipes WHERE id = ?', [id]);
    await db.run('DELETE FROM foods WHERE id = ?', [`recipe:${id}`]);
  });
}

// ── Configuración ──────────────────────────────────────────────────────────

export async function getSetting<T>(db: Db, key: string, fallback: T): Promise<T> {
  const r = await db.first<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  return r ? (JSON.parse(r.value) as T) : fallback;
}

export async function setSetting(db: Db, key: string, value: unknown): Promise<void> {
  await db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, JSON.stringify(value)]);
}

export const getGoals = (db: Db) => getSetting<Goals>(db, 'goals', EMPTY_GOALS);
export const setGoals = (db: Db, g: Goals) => setSetting(db, 'goals', g);

export type Profile = { name: string };
export const getProfile = (db: Db) => getSetting<Profile>(db, 'profile', { name: '' });
export const setProfile = (db: Db, p: Profile) => setSetting(db, 'profile', p);

// ── Caché de API ───────────────────────────────────────────────────────────

export async function cacheGet<T>(db: Db, key: string, maxAgeMs: number): Promise<T | null> {
  const r = await db.first<{ value: string; stored_at: number }>('SELECT value, stored_at FROM api_cache WHERE key = ?', [key]);
  if (!r || Date.now() - r.stored_at > maxAgeMs) return null;
  return JSON.parse(r.value) as T;
}

export async function cachePut(db: Db, key: string, value: unknown): Promise<void> {
  await db.run('INSERT OR REPLACE INTO api_cache (key, value, stored_at) VALUES (?, ?, ?)', [key, JSON.stringify(value), Date.now()]);
}

// ── Exportar / borrar ──────────────────────────────────────────────────────

export async function exportAll(db: Db): Promise<Record<string, unknown>> {
  const tables = ['entries', 'foods', 'recipes', 'favorites', 'recents', 'settings', 'reminders'];
  const out: Record<string, unknown> = { app: 'NUTRICA', exportedAt: new Date().toISOString(), format: 1 };
  for (const t of tables) {
    const rows = await db.all<Record<string, unknown>>(`SELECT * FROM ${t}`);
    out[t] = rows.map((r) => (typeof r.data === 'string' ? { ...r, data: JSON.parse(r.data) } : r));
  }
  return out;
}

export async function deleteAllData(db: Db): Promise<void> {
  await db.transaction(async () => {
    for (const t of ['entries', 'foods', 'recipes', 'favorites', 'recents', 'settings', 'reminders', 'api_cache']) {
      await db.run(`DELETE FROM ${t}`);
    }
  });
}
