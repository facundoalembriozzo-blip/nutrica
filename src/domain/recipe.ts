import type { Basis, DataQuality, Food, FoodState } from './food';
import {
  type NutrientProfile,
  type ProfileSum,
  scaleProfile,
  sumProfiles,
  sumToProfile,
} from './nutrients';

export type RecipeIngredient = {
  /** Copia de los datos del alimento al momento de agregarlo (las recetas no cambian si cambia la fuente). */
  foodId: string | null;
  name: string;
  basis: Basis;
  per100: NutrientProfile;
  density: number | null;
  quality: DataQuality;
  /** Cantidad en la unidad base del ingrediente (g o ml). */
  amount: number;
  /** Estado del alimento tal como se pesó: crudo o cocido. */
  state: FoodState;
};

export type RecipeInput = {
  name: string;
  ingredients: RecipeIngredient[];
  servings: number;
  /** Peso final comestible de la preparación ya cocida, en gramos (opcional pero recomendado). */
  finalWeightGrams: number | null;
};

export type RecipeResult = {
  sum: ProfileSum;
  total: NutrientProfile;
  perServing: NutrientProfile;
  /** Suma de pesos de ingredientes en gramos, o null si algún ingrediente en ml no tiene densidad. */
  rawWeightGrams: number | null;
  /** Peso usado para calcular por 100 g: el final si existe; si no, el crudo (aproximado). */
  weightBasisGrams: number | null;
  per100g: NutrientProfile | null;
  servingGrams: number | null;
  approximate: boolean;
  reasons: string[];
  quality: DataQuality;
};

export class RecipeError extends Error {}

export function ingredientGrams(i: RecipeIngredient): number | null {
  if (i.basis === 'g') return i.amount;
  return i.density !== null && i.density > 0 ? i.amount * i.density : null;
}

export function computeRecipe(input: RecipeInput): RecipeResult {
  if (input.ingredients.length === 0) throw new RecipeError('La receta necesita al menos un ingrediente.');
  if (!(input.servings > 0)) throw new RecipeError('La cantidad de porciones debe ser mayor a 0.');
  if (input.finalWeightGrams !== null && !(input.finalWeightGrams > 0)) {
    throw new RecipeError('El peso final debe ser mayor a 0.');
  }

  const contributions = input.ingredients.map((i) => scaleProfile(i.per100, i.amount, 100));
  const sum = sumProfiles(contributions);
  const total = sumToProfile(sum);
  const perServing = scaleProfile(total, 1, input.servings);

  let rawWeightGrams: number | null = 0;
  for (const i of input.ingredients) {
    const g = ingredientGrams(i);
    if (g === null) {
      rawWeightGrams = null;
      break;
    }
    rawWeightGrams += g;
  }

  const reasons: string[] = [];
  let approximate = false;
  let weightBasisGrams: number | null;
  if (input.finalWeightGrams !== null) {
    weightBasisGrams = input.finalWeightGrams;
  } else {
    weightBasisGrams = rawWeightGrams;
    approximate = true;
    reasons.push(
      'No se indicó el peso final cocido: los valores por 100 g se calcularon con el peso de los ingredientes y pueden diferir, porque la cocción hace perder o ganar agua.',
    );
  }
  if (input.ingredients.some((i) => i.quality === 'estimated')) {
    approximate = true;
    reasons.push('Al menos un ingrediente tiene valores estimados.');
  }
  for (const k of ['kcal', 'protein', 'carbs', 'fat'] as const) {
    if (sum.missing[k] > 0) {
      reasons.push(`${sum.missing[k]} ingrediente(s) no informan ${k === 'kcal' ? 'energía' : k === 'protein' ? 'proteínas' : k === 'carbs' ? 'carbohidratos' : 'grasas'}: el total de ese nutriente es un mínimo.`);
    }
  }

  const per100g = weightBasisGrams !== null && weightBasisGrams > 0 ? scaleProfile(total, 100, weightBasisGrams) : null;
  const servingGrams = weightBasisGrams !== null ? weightBasisGrams / input.servings : null;

  return {
    sum,
    total,
    perServing,
    rawWeightGrams,
    weightBasisGrams,
    per100g,
    servingGrams,
    approximate,
    reasons,
    quality: approximate ? 'estimated' : 'user',
  };
}

/** Convierte una receta calculada en un alimento registrable (por gramos o por porción). */
export function recipeToFood(recipeId: string, input: RecipeInput, result: RecipeResult, imageUrl: string | null = null): Food {
  if (result.per100g === null || result.servingGrams === null) {
    throw new RecipeError('Indicá el peso final de la preparación: hay ingredientes en ml sin densidad conocida.');
  }
  return {
    id: `recipe:${recipeId}`,
    name: input.name,
    brand: null,
    imageUrl,
    basis: 'g',
    per100: result.per100g,
    density: null,
    portions: [{ label: input.servings === 1 ? 'Receta completa' : `1 porción (1/${input.servings})`, amount: result.servingGrams }],
    quality: result.quality,
    source: { db: 'recipe', recipeId },
    state: 'cocido',
    note: result.approximate ? result.reasons.join(' ') : null,
    category: 'Recetas',
    barcode: null,
  };
}
