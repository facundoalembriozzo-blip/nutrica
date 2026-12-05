/**
 * Pruebas contra las APIs REALES (requieren Internet). Ejecutar con: npm run test:live
 * Verifican que el escáner y el buscador consultan las fuentes de verdad, no datos simulados.
 */
import { fetchProductByBarcode, OffError, searchProducts } from '../../src/api/openFoodFacts';
import { searchUsda } from '../../src/api/usda';

describe('APIs reales', () => {
  test('código de barras real → producto de Open Food Facts con nutrientes', async () => {
    // Nutella 400 g (código público ampliamente cargado en OFF)
    const f = await fetchProductByBarcode('3017620422003');
    expect(f.id).toBe('off:3017620422003');
    expect(f.per100.kcal).toBeGreaterThan(400);
    expect(f.per100.fat).toBeGreaterThan(20);
    expect(f.quality).toBe('verified');
    expect(f.source.db).toBe('off');
  });

  test('código inexistente → error "no encontrado" (no se inventa un producto)', async () => {
    await expect(fetchProductByBarcode('0000000000017')).rejects.toBeInstanceOf(OffError);
  });

  test('búsqueda por nombre en Open Food Facts', async () => {
    const r = await searchProducts('dulce de leche');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((f) => f.per100.kcal !== null || f.per100.protein !== null)).toBe(true);
  });

  test('búsqueda en USDA FoodData Central (DEMO_KEY)', async () => {
    try {
      const r = await searchUsda('arroz cocido', 'DEMO_KEY', 5);
      expect(r.length).toBeGreaterThan(0);
      expect(r[0].source.db).toBe('usda');
    } catch (e) {
      // DEMO_KEY tiene un límite muy bajo por hora: si se agotó, se informa pero no falla la suite.
      expect(String(e)).toMatch(/límite|limit/i);
    }
  });
});
