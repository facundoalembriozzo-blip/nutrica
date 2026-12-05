import { cleanProfile } from '../../src/domain/nutrients';
import { computeRecipe, type RecipeIngredient, RecipeError, recipeToFood } from '../../src/domain/recipe';

const ing = (name: string, per100: Record<string, number>, amount: number, extra: Partial<RecipeIngredient> = {}): RecipeIngredient => ({
  foodId: null, name, basis: 'g', per100: cleanProfile(per100), density: null, quality: 'generic', amount, state: 'crudo', ...extra,
});

describe('recetas', () => {
  // Arroz crudo 360 kcal/100 g, aceite 884 kcal/100 g
  const ingredients = [
    ing('Arroz crudo', { kcal: 360, protein: 6.6, carbs: 79, fat: 0.6, fiber: 1.3 }, 200),
    ing('Aceite', { kcal: 884, protein: 0, carbs: 0, fat: 100, fiber: 0 }, 10),
  ];

  test('suma correctamente los nutrientes de cada ingrediente', () => {
    const r = computeRecipe({ name: 'Arroz', ingredients, servings: 4, finalWeightGrams: 600 });
    expect(r.total.kcal).toBeCloseTo(720 + 88.4, 10);
    expect(r.total.protein).toBeCloseTo(13.2, 10);
    expect(r.total.fat).toBeCloseTo(1.2 + 10, 10);
    expect(r.perServing.kcal).toBeCloseTo((720 + 88.4) / 4, 10);
  });

  test('por 100 g usa el peso final cocido (el agua absorbida diluye la concentración)', () => {
    const r = computeRecipe({ name: 'Arroz', ingredients, servings: 4, finalWeightGrams: 600 });
    expect(r.rawWeightGrams).toBe(210);
    expect(r.per100g!.kcal).toBeCloseTo((808.4 * 100) / 600, 10);
    // si se hubiera usado el peso crudo, el resultado sería casi 3 veces mayor
    expect(r.per100g!.kcal).toBeLessThan((808.4 * 100) / 210);
    expect(r.approximate).toBe(false);
    expect(r.quality).toBe('user');
  });

  test('sin peso final el resultado se marca como aproximado', () => {
    const r = computeRecipe({ name: 'Arroz', ingredients, servings: 2, finalWeightGrams: null });
    expect(r.approximate).toBe(true);
    expect(r.quality).toBe('estimated');
    expect(r.reasons.join(' ')).toMatch(/peso final/);
  });

  test('una porción registrada equivale exactamente a total / porciones', () => {
    const input = { name: 'Arroz', ingredients, servings: 4, finalWeightGrams: 600 };
    const r = computeRecipe(input);
    const f = recipeToFood('r1', input, r);
    const portion = f.portions[0].amount;
    expect(portion).toBe(150);
    expect((f.per100.kcal! * portion) / 100).toBeCloseTo(r.perServing.kcal!, 10);
  });

  test('ingredientes estimados o con datos faltantes se informan', () => {
    const r = computeRecipe({
      name: 'X',
      ingredients: [ing('A', { kcal: 100 }, 100, { quality: 'estimated' }), ing('B', { kcal: 50, protein: 2 }, 100)],
      servings: 1,
      finalWeightGrams: 180,
    });
    expect(r.approximate).toBe(true);
    expect(r.sum.missing.protein).toBe(1);
    expect(r.total.protein).toBe(2);
  });

  test('líquidos en ml sin densidad requieren peso final', () => {
    const caldo = ing('Caldo', { kcal: 5 }, 500, { basis: 'ml', density: null });
    const r = computeRecipe({ name: 'Sopa', ingredients: [caldo], servings: 2, finalWeightGrams: null });
    expect(r.rawWeightGrams).toBeNull();
    expect(r.per100g).toBeNull();
    expect(() => recipeToFood('s', { name: 'Sopa', ingredients: [caldo], servings: 2, finalWeightGrams: null }, r)).toThrow(RecipeError);
  });

  test('validaciones', () => {
    expect(() => computeRecipe({ name: 'x', ingredients: [], servings: 1, finalWeightGrams: null })).toThrow(RecipeError);
    expect(() => computeRecipe({ name: 'x', ingredients, servings: 0, finalWeightGrams: null })).toThrow(RecipeError);
  });
});
