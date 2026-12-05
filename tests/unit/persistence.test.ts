/**
 * Persistencia con el MISMO esquema y SQL que usa la app (sql.js = SQLite en WebAssembly, igual que la PWA).
 * El "cierre de la app" se simula descartando la instancia y reabriendo desde los bytes guardados.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import initSqlJs from 'sql.js';
import { migrate } from '../../src/data/db/schema';
import { createSqlJsDb } from '../../src/data/db/sqljs';
import type { Db } from '../../src/data/db/types';
import * as repo from '../../src/data/repo';
import { seedFoodById, searchSeed, SEED_FOODS } from '../../src/data/seed';
import { buildEntry } from '../../src/domain/log';
import { computeRecipe, recipeToFood } from '../../src/domain/recipe';
import { listReminders, saveReminder } from '../../src/services/reminderStore';
import { searchOffline, lookupBarcode } from '../../src/services/foodSearch';

const file = path.join(os.tmpdir(), `nutrica-test-${process.pid}.sqlite`);
let SQL: Awaited<ReturnType<typeof initSqlJs>>;

async function open(): Promise<Db> {
  const initial = fs.existsSync(file) ? new Uint8Array(fs.readFileSync(file)) : null;
  const db = createSqlJsDb(SQL, initial, async (bytes) => fs.writeFileSync(file, bytes));
  await migrate(db);
  return db;
}

beforeAll(async () => {
  SQL = await initSqlJs();
  if (fs.existsSync(file)) fs.unlinkSync(file);
});
afterAll(() => {
  if (fs.existsSync(file)) fs.unlinkSync(file);
});

const arroz = () => seedFoodById('fdc:168878')!;

describe('persistencia', () => {
  test('los registros sobreviven al cierre y reapertura de la app', async () => {
    const db1 = await open();
    const e = buildEntry({ id: 'e1', date: '2026-12-05', meal: 'almuerzo', food: arroz(), quantity: 150, unit: 'g', unitLabel: 'g' });
    await repo.addEntry(db1, e);
    await repo.setGoals(db1, { kcal: 2000, protein: 100, carbs: null, fat: null, fiber: 25 });
    await repo.setProfile(db1, { name: 'Facu' });

    const db2 = await open(); // "reinicio"
    const back = await repo.entriesForDate(db2, '2026-12-05');
    expect(back).toHaveLength(1);
    expect(back[0].amount).toBe(150);
    expect(back[0].per100.kcal).toBe(130); // copia guardada (USDA SR 168878)
    expect(await repo.getGoals(db2)).toEqual({ kcal: 2000, protein: 100, carbs: null, fat: null, fiber: 25 });
    expect((await repo.getProfile(db2)).name).toBe('Facu');
    expect((await repo.listRecents(db2)).map((f) => f.id)).toContain('fdc:168878');
  });

  test('editar, duplicar y eliminar registros', async () => {
    const db = await open();
    const e = (await repo.entriesForDate(db, '2026-12-05'))[0];
    await repo.updateEntry(db, { ...e, quantity: 200, amount: 200, meal: 'cena' });
    let list = await repo.entriesForDate(db, '2026-12-05');
    expect(list[0].amount).toBe(200);
    expect(list[0].meal).toBe('cena');
    const dup = await repo.duplicateEntry(db, e.id);
    expect(dup!.id).not.toBe(e.id);
    list = await repo.entriesForDate(db, '2026-12-05');
    expect(list).toHaveLength(2);
    await repo.deleteEntry(db, e.id);
    const reopened = await open();
    list = await repo.entriesForDate(reopened, '2026-12-05');
    expect(list.map((x) => x.id)).toEqual([dup!.id]);
  });

  test('una transacción fallida no deja datos a medias', async () => {
    const db = await open();
    await expect(
      db.transaction(async () => {
        await db.run("INSERT INTO settings (key, value) VALUES ('tmp', '1')");
        throw new Error('falla simulada');
      }),
    ).rejects.toThrow('falla simulada');
    expect(await db.first("SELECT * FROM settings WHERE key = 'tmp'")).toBeNull();
  });

  test('favoritos, alimentos propios y recetas persisten', async () => {
    const db = await open();
    await repo.setFavorite(db, arroz(), true);
    const custom = { ...arroz(), id: 'user:abc', name: 'Mi tarta', source: { db: 'user' as const }, quality: 'user' as const };
    await repo.saveFood(db, custom, 'user');
    const input = { name: 'Arroz con aceite', ingredients: [{ foodId: 'fdc:168878', name: 'Arroz', basis: 'g' as const, per100: arroz().per100, density: null, quality: 'generic' as const, amount: 300, state: 'cocido' as const }], servings: 2, finalWeightGrams: 300 };
    const r = computeRecipe(input);
    await repo.saveRecipe(db, 'r1', input, recipeToFood('r1', input, r));

    const db2 = await open();
    expect((await repo.listFavorites(db2)).map((f) => f.id)).toEqual(['fdc:168878']);
    expect((await repo.listFoods(db2, 'user')).map((f) => f.name)).toEqual(['Mi tarta']);
    expect((await repo.listRecipes(db2))[0].input.name).toBe('Arroz con aceite');
    const rf = await repo.getFood(db2, 'recipe:r1');
    expect(rf!.per100.kcal).toBeCloseTo(130, 10);
    await repo.deleteRecipe(db2, 'r1');
    expect(await repo.getFood(db2, 'recipe:r1')).toBeNull();
  });

  test('recordatorios configurados persisten', async () => {
    const db = await open();
    const list = await listReminders(db);
    await saveReminder(db, { ...list[0], enabled: true, hour: 7, minute: 45 });
    const again = await listReminders(await open());
    expect(again[0]).toMatchObject({ id: 'desayuno', enabled: true, hour: 7, minute: 45 });
  });

  test('exportar y borrar todos los datos', async () => {
    const db = await open();
    const dump = await repo.exportAll(db);
    expect(Array.isArray(dump.entries)).toBe(true);
    await repo.deleteAllData(db);
    const db2 = await open();
    expect(await repo.entriesBetween(db2, '2000-01-01', '2100-01-01')).toHaveLength(0);
    expect(await repo.listFavorites(db2)).toHaveLength(0);
  });
});

describe('funcionamiento sin conexión', () => {
  const realFetch = global.fetch;
  afterEach(() => { global.fetch = realFetch; });

  test('la base local de alimentos argentinos funciona sin red', async () => {
    global.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed'))) as never;
    expect(SEED_FOODS.length).toBeGreaterThanOrEqual(80);
    for (const q of ['milanesa', 'asado', 'pollo', 'arroz', 'fideos', 'empanada', 'pan', 'mate', 'medialuna', 'dulce de leche', 'leche', 'yogur', 'banana', 'tomate']) {
      expect(searchSeed(q).length).toBeGreaterThan(0);
    }
    const db = await open();
    const sections = await searchOffline(db, 'dulce de leche');
    expect(sections.find((s) => s.key === 'generic')!.foods[0].name).toBe('Dulce de leche');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('las equivalencias aproximadas quedan marcadas como estimadas', () => {
    expect(seedFoodById('fdc:174987')!.quality).toBe('estimated'); // medialuna ≈ croissant
    expect(seedFoodById('fdc:174987')!.note).toMatch(/croissant/i);
    expect(seedFoodById('fdc:173461')!.quality).toBe('generic'); // dulce de leche: registro directo
  });

  test('sin red, el escáner usa la copia guardada del producto si existe', async () => {
    const db = await open();
    const product = { ...arroz(), id: 'off:7790580660000', source: { db: 'off' as const, code: '7790580660000', url: 'x' }, quality: 'verified' as const };
    await repo.saveFood(db, product, 'cache');
    global.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed'))) as never;
    const r = await lookupBarcode(db, '7790580660000');
    expect(r.fromCache).toBe(true);
    expect(r.food.id).toBe('off:7790580660000');
    await expect(lookupBarcode(db, '7790070000001')).rejects.toThrow();
  });
});
