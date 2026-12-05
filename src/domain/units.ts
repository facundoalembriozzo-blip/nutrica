import type { Basis, Food } from './food';

/** Unidades que el usuario puede elegir al registrar. */
export type InputUnit = 'g' | 'ml' | { portion: number };

export class UnitConversionError extends Error {}

/**
 * Convierte una cantidad ingresada a la unidad base del alimento (g o ml).
 * Nunca asume que 1 g = 1 ml: la conversión entre masa y volumen requiere densidad conocida.
 */
export function toBasisAmount(food: Pick<Food, 'basis' | 'density' | 'portions'>, quantity: number, unit: InputUnit): number {
  if (!Number.isFinite(quantity) || quantity < 0) throw new UnitConversionError('Cantidad inválida');
  if (typeof unit === 'object') {
    const p = food.portions[unit.portion];
    if (!p) throw new UnitConversionError('Porción inexistente');
    return quantity * p.amount;
  }
  if (unit === food.basis) return quantity;
  if (food.density === null || !(food.density > 0)) {
    throw new UnitConversionError(
      unit === 'ml'
        ? 'No se conoce la densidad de este alimento: ingresá la cantidad en gramos.'
        : 'No se conoce la densidad de este alimento: ingresá la cantidad en mililitros.',
    );
  }
  // density = g/ml
  return unit === 'ml' ? quantity * food.density /* ml → g */ : quantity / food.density /* g → ml */;
}

/** Unidades disponibles para un alimento (la otra unidad de masa/volumen solo si hay densidad). */
export function availableUnits(food: Pick<Food, 'basis' | 'density'>): Basis[] {
  const other: Basis = food.basis === 'g' ? 'ml' : 'g';
  return food.density !== null && food.density > 0 ? [food.basis, other] : [food.basis];
}

export function unitLabel(unit: InputUnit, food?: Pick<Food, 'portions'>): string {
  if (typeof unit === 'object') return food?.portions[unit.portion]?.label ?? 'porción';
  return unit === 'g' ? 'g' : 'ml';
}

/** Serialización estable para guardar en la base de datos. */
export function serializeUnit(unit: InputUnit): string {
  return typeof unit === 'object' ? `portion:${unit.portion}` : unit;
}

export function parseUnit(raw: string): InputUnit {
  if (raw === 'g' || raw === 'ml') return raw;
  const m = /^portion:(\d+)$/.exec(raw);
  if (m) return { portion: Number(m[1]) };
  throw new UnitConversionError(`Unidad desconocida: ${raw}`);
}
