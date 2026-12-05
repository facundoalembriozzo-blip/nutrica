import { isValidBarcode, offNutrients, offToFood } from '../../src/api/openFoodFacts';
import { fdcToFood, translateQuery } from '../../src/api/usda';

describe('Open Food Facts → NUTRICA', () => {
  test('dígito verificador EAN/UPC', () => {
    expect(isValidBarcode('7622300489435')).toBe(false); // dígito verificador alterado
    expect(isValidBarcode('7622300489434')).toBe(true);
    expect(isValidBarcode('123')).toBe(false);
  });

  test('extrae nutrientes por 100 g sin inventar los faltantes', () => {
    const p = offNutrients({ 'energy-kcal_100g': 196, proteins_100g: 15.4, carbohydrates_100g: 10.8, fat_100g: 10, sodium_100g: 0.632 });
    expect(p.kcal).toBe(196);
    expect(p.sodium).toBeCloseTo(632, 10);
    expect(p.fiber).toBeNull();
    expect(p.sugars).toBeNull();
  });

  test('energía solo en kJ se convierte exactamente; sal → sodio', () => {
    const p = offNutrients({ 'energy-kj_100g': 836.8, salt_100g: 1 });
    expect(p.kcal).toBeCloseTo(200, 10);
    expect(p.sodium).toBeCloseTo(400, 10);
  });

  test('producto sin datos nutricionales no se ofrece como registrable', () => {
    expect(offToFood({ code: '123', product_name: 'X', nutriments: {} })).toBeNull();
  });

  test('líquidos por 100 ml quedan con base ml y sin densidad inventada', () => {
    const f = offToFood({ code: '7790895000997', product_name: 'Gaseosa', nutrition_data_per: '100ml', nutriments: { 'energy-kcal_100g': 42 } })!;
    expect(f.basis).toBe('ml');
    expect(f.density).toBeNull();
    expect(f.quality).toBe('verified');
  });
});

describe('USDA', () => {
  test('traduce consultas habituales', () => {
    expect(translateQuery('Pollo asado')).toBe('chicken roasted');
  });
  test('convierte nutrientes por número y deja null lo que falta', () => {
    const f = fdcToFood({ fdcId: 1, description: 'Rice, white, cooked', dataType: 'SR Legacy', foodNutrients: [{ nutrientId: 1008, value: 130 }, { nutrientNumber: '203', value: 2.7 }] });
    expect(f.per100.kcal).toBe(130);
    expect(f.per100.protein).toBe(2.7);
    expect(f.per100.fat).toBeNull();
    expect(f.state).toBe('cocido');
  });
});
