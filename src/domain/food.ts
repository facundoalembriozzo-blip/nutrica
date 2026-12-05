import type { NutrientProfile } from './nutrients';

/**
 * Calidad / procedencia de los valores, tal como se le muestra al usuario.
 * - verified:  producto específico identificado (código de barras / ficha de producto).
 * - generic:   base de datos genérica (USDA) con coincidencia directa.
 * - user:      ingresado por el usuario (alimento propio o receta con peso final).
 * - estimated: estimación (equivalente aproximado, receta sin peso final, foto con IA, conversión aproximada).
 */
export type DataQuality = 'verified' | 'generic' | 'user' | 'estimated';

export const QUALITY_LABEL: Record<DataQuality, string> = {
  verified: 'Producto específico',
  generic: 'Base genérica',
  user: 'Cargado por vos',
  estimated: 'Estimado',
};

export const QUALITY_DESCRIPTION: Record<DataQuality, string> = {
  verified: 'Valores de la ficha de este producto (por código de barras o marca), tomados de su rótulo.',
  generic: 'Valores de una base de datos de referencia para un alimento genérico, no para una marca.',
  user: 'Valores que ingresaste vos o calculados a partir de tus ingredientes.',
  estimated: 'Aproximación: puede diferir del alimento real. Revisala si necesitás precisión.',
};

export type FoodSource =
  | { db: 'off'; code: string; url: string; lastModified?: number | null }
  | { db: 'usda'; fdcId: number; dataset: string; description: string }
  | { db: 'user' }
  | { db: 'recipe'; recipeId: string }
  | { db: 'photo' };

/** Unidad base de la composición: por 100 g o por 100 ml. */
export type Basis = 'g' | 'ml';

export type Portion = {
  label: string;
  /** Cantidad equivalente en la unidad base del alimento (gramos o ml según `basis`). */
  amount: number;
};

export type FoodState = 'crudo' | 'cocido' | 'listo' | null;

export type Food = {
  id: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  basis: Basis;
  /** Composición por 100 unidades de `basis`. */
  per100: NutrientProfile;
  /** Densidad en g/ml, solo si se conoce de la fuente. Sin densidad no se convierte g↔ml. */
  density: number | null;
  portions: Portion[];
  quality: DataQuality;
  source: FoodSource;
  state: FoodState;
  /** Aclaraciones visibles (equivalencias, advertencias de la fuente). */
  note: string | null;
  category: string | null;
  barcode: string | null;
};

export function sourceLabel(source: FoodSource): string {
  switch (source.db) {
    case 'off':
      return 'Open Food Facts';
    case 'usda':
      return `USDA FoodData Central · ${source.dataset}`;
    case 'user':
      return 'Alimento propio';
    case 'recipe':
      return 'Receta propia';
    case 'photo':
      return 'Estimación por foto';
  }
}

export const STATE_LABEL: Record<Exclude<FoodState, null>, string> = {
  crudo: 'Crudo',
  cocido: 'Cocido',
  listo: 'Listo para consumir',
};
