import { cleanProfile, emptyProfile, formatNutrient, kjToKcal, NUTRIENT_KEYS, scaleProfile, sumProfiles, sumToProfile, type NutrientProfile } from '../../src/domain/nutrients';
import { availableUnits, toBasisAmount, UnitConversionError } from '../../src/domain/units';
import { buildEntry, dailyAverages, entryNutrients, summarizeDay } from '../../src/domain/log';
import type { Food } from '../../src/domain/food';
import { parseGoal } from '../../src/domain/goals';
import { buildCustomFood } from '../../src/domain/customFood';

const base: NutrientProfile = { kcal: 200, protein: 10, carbs: 20, fat: 8, fiber: 4, sugars: 5, satFat: 2, sodium: 300 };

function food(over: Partial<Food> = {}): Food {
  return {
    id: 'test:1', name: 'Test', brand: null, imageUrl: null, basis: 'g', per100: { ...base }, density: null, portions: [],
    quality: 'generic', source: { db: 'user' }, state: null, note: null, category: null, barcode: null, ...over,
  };
}

describe('motor nutricional', () => {
  test('ejemplo del enunciado: 150 g de un alimento de 200 kcal/10/20/8/4 por 100 g', () => {
    const r = scaleProfile(base, 150);
    expect(r.kcal).toBe(300);
    expect(r.protein).toBe(15);
    expect(r.carbs).toBe(30);
    expect(r.fat).toBe(12);
    expect(r.fiber).toBe(6);
  });

  test('150 g = exactamente 1,5 × los nutrientes de 100 g, para TODOS los nutrientes', () => {
    const r100 = scaleProfile(base, 100);
    const r150 = scaleProfile(base, 150);
    for (const k of NUTRIENT_KEYS) expect(r150[k]).toBeCloseTo((r100[k] as number) * 1.5, 12);
  });

  test('la proporción es lineal y no redondea internamente', () => {
    const p = cleanProfile({ kcal: 33.333, protein: 1.111 });
    const r = scaleProfile(p, 37);
    expect(r.kcal).toBeCloseTo(12.33321, 10);
    expect(r.protein).toBeCloseTo(0.41107, 10);
    expect(formatNutrient('kcal', r.kcal)).toBe('12 kcal');
    expect(formatNutrient('protein', r.protein)).toBe('0,4 g');
  });

  test('0 g da 0 y cantidades negativas se rechazan', () => {
    expect(scaleProfile(base, 0).kcal).toBe(0);
    expect(() => scaleProfile(base, -1)).toThrow(RangeError);
  });

  test('los datos faltantes siguen faltando: nunca se convierten en cero', () => {
    const p = cleanProfile({ kcal: 100, protein: undefined, fiber: '', fat: 'abc', carbs: -3 });
    expect(p.protein).toBeNull();
    expect(p.fiber).toBeNull();
    expect(p.fat).toBeNull();
    expect(p.carbs).toBeNull();
    const r = scaleProfile(p, 250);
    expect(r.kcal).toBe(250);
    expect(r.fiber).toBeNull();
    expect(formatNutrient('fiber', r.fiber)).toBe('s/d');
  });

  test('las sumas informan cuántos aportes no tenían el dato', () => {
    const a = cleanProfile({ kcal: 100, fiber: 2 });
    const b = cleanProfile({ kcal: 50 });
    const s = sumProfiles([a, b]);
    expect(s.totals.kcal).toBe(150);
    expect(s.totals.fiber).toBe(2);
    expect(s.missing.fiber).toBe(1);
    expect(s.missing.kcal).toBe(0);
    // si ningún aporte tiene el dato, el perfil sumado es null, no 0
    expect(sumToProfile(sumProfiles([b, b])).fiber).toBeNull();
    expect(sumToProfile(sumProfiles([emptyProfile()])).kcal).toBeNull();
  });

  test('conversión kJ → kcal exacta', () => {
    expect(kjToKcal(418.4)).toBeCloseTo(100, 10);
  });
});

describe('conversión de cantidades', () => {
  test('sin densidad no se asume 100 g = 100 ml', () => {
    const f = food({ density: null });
    expect(availableUnits(f)).toEqual(['g']);
    expect(() => toBasisAmount(f, 100, 'ml')).toThrow(UnitConversionError);
  });

  test('con densidad conocida convierte ml → g', () => {
    const leche = food({ density: 1.0313 });
    expect(availableUnits(leche)).toEqual(['g', 'ml']);
    expect(toBasisAmount(leche, 200, 'ml')).toBeCloseTo(206.26, 10);
    const r = entryNutrients({ per100: leche.per100, amount: toBasisAmount(leche, 200, 'ml') });
    expect(r.kcal).toBeCloseTo(412.52, 10);
  });

  test('alimentos por 100 ml convierten g → ml con la densidad', () => {
    const aceite = food({ basis: 'ml', density: 0.913 });
    expect(toBasisAmount(aceite, 91.3, 'g')).toBeCloseTo(100, 10);
  });

  test('porciones caseras usan su equivalencia en gramos', () => {
    const f = food({ portions: [{ label: '1 taza', amount: 158 }] });
    expect(toBasisAmount(f, 2, { portion: 0 })).toBe(316);
    expect(() => toBasisAmount(f, 1, { portion: 3 })).toThrow(UnitConversionError);
  });
});

describe('registros y totales diarios', () => {
  test('el registro guarda una copia de la composición: cambios posteriores del alimento no alteran el historial', () => {
    const f = food();
    const e = buildEntry({ id: 'e1', date: '2026-12-05', meal: 'almuerzo', food: f, quantity: 150, unit: 'g', unitLabel: 'g', now: 1 });
    (f.per100 as NutrientProfile).kcal = 999; // la fuente "cambia"
    expect(entryNutrients(e).kcal).toBe(300);
  });

  test('totales por día y por comida', () => {
    const f = food();
    const entries = [
      buildEntry({ id: 'a', date: '2026-12-05', meal: 'desayuno', food: food(), quantity: 50, unit: 'g', unitLabel: 'g', now: 1 }),
      buildEntry({ id: 'b', date: '2026-12-05', meal: 'almuerzo', food: f, quantity: 150, unit: 'g', unitLabel: 'g', now: 2 }),
      buildEntry({ id: 'c', date: '2026-12-05', meal: 'almuerzo', food: food({ per100: cleanProfile({ kcal: 100 }) }), quantity: 100, unit: 'g', unitLabel: 'g', now: 3 }),
    ];
    const s = summarizeDay(entries);
    expect(s.sum.totals.kcal).toBe(100 + 300 + 100);
    expect(s.byMeal.almuerzo.sum.totals.kcal).toBe(400);
    expect(s.byMeal.desayuno.sum.totals.protein).toBe(5);
    expect(s.sum.missing.protein).toBe(1);
    expect(s.byMeal.cena.entries).toHaveLength(0);
  });

  test('los promedios usan solo días con registros reales', () => {
    const e = buildEntry({ id: 'a', date: '2026-12-01', meal: 'cena', food: food(), quantity: 100, unit: 'g', unitLabel: 'g', now: 1 });
    const r = dailyAverages([{ date: '2026-12-01', entries: [e] }, { date: '2026-12-02', entries: [] }]);
    expect(r.daysWithData).toBe(1);
    expect(r.averages!.kcal).toBe(200);
    expect(dailyAverages([{ date: 'x', entries: [] }]).averages).toBeNull();
  });
});

describe('objetivos', () => {
  test('vacío = sin objetivo; valores inválidos se rechazan', () => {
    expect(parseGoal('', 'kcal')).toEqual({ value: null, error: null });
    expect(parseGoal('2000', 'kcal').value).toBe(2000);
    expect(parseGoal('120,5', 'protein').value).toBe(120.5);
    expect(parseGoal('-5', 'fat').error).toBeTruthy();
    expect(parseGoal('99999', 'kcal').error).toBeTruthy();
  });
});

describe('alimentos personalizados', () => {
  test('valores por porción se normalizan a 100 g y los vacíos quedan sin dato', () => {
    const r = buildCustomFood('user:x', {
      name: 'Barrita', brand: '', basis: 'g', reference: '30',
      values: { kcal: '120', protein: '3', carbs: '18', fat: '4', fiber: '' }, imageUrl: null, barcode: null,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.food.per100.kcal).toBeCloseTo(400, 10);
    expect(r.food.per100.protein).toBeCloseTo(10, 10);
    expect(r.food.per100.fiber).toBeNull();
    expect(r.food.portions[0].amount).toBe(30);
    expect(r.food.quality).toBe('user');
  });

  test('valida nombre, referencia y coherencia', () => {
    const r = buildCustomFood('user:y', { name: '', brand: '', basis: 'g', reference: '0', values: { kcal: '', protein: '50', carbs: '', fat: '', fiber: '' }, imageUrl: null, barcode: null });
    expect(r.ok).toBe(false);
  });
});
