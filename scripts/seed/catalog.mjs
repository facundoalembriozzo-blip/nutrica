// Catálogo curado de alimentos genéricos habituales en Argentina, mapeados a registros oficiales
// de USDA FoodData Central (SR Legacy 2018-04 y FNDDS 2024-10-31, dominio público / CC0).
//
// match: 'exact'   → el registro USDA describe el mismo alimento (calidad "base genérica").
//        'approx'  → no existe el alimento argentino en USDA; se usa el equivalente más cercano
//                    y la app lo marca como ESTIMADO, mostrando la nota al usuario.
// state: 'crudo' | 'cocido' | 'listo' (listo para consumir / no aplica)
export const CATALOG = [
  // Cereales, panes y pastas
  { id: 168878, es: 'Arroz blanco cocido', aliases: ['arroz'], state: 'cocido', match: 'exact', cat: 'Cereales' },
  { id: 169704, es: 'Arroz integral cocido', aliases: ['arroz integral'], state: 'cocido', match: 'exact', cat: 'Cereales' },
  { id: 169737, es: 'Fideos secos cocidos (sin sal)', aliases: ['fideos', 'pasta', 'tallarines', 'spaghetti'], state: 'cocido', match: 'exact', cat: 'Cereales' },
  { id: 169728, es: 'Pasta fresca cocida', aliases: ['pasta fresca', 'fideos frescos'], state: 'cocido', match: 'exact', cat: 'Cereales' },
  { id: 2708722, es: 'Ñoquis de papa', aliases: ['ñoquis', 'noquis', 'gnocchi'], state: 'cocido', match: 'exact', cat: 'Cereales' },
  { id: 2708374, es: 'Polenta cocida (sin grasa agregada)', aliases: ['polenta'], state: 'cocido', match: 'exact', cat: 'Cereales' },
  { id: 169705, es: 'Avena arrollada', aliases: ['avena'], state: 'crudo', match: 'exact', cat: 'Cereales' },
  { id: 172675, es: 'Pan francés', aliases: ['pan', 'flauta', 'baguette', 'mignon'], state: 'listo', match: 'exact', cat: 'Panes' },
  { id: 174924, es: 'Pan de molde blanco', aliases: ['pan lactal', 'pan de molde'], state: 'listo', match: 'exact', cat: 'Panes' },
  { id: 172688, es: 'Pan integral de molde', aliases: ['pan integral'], state: 'listo', match: 'exact', cat: 'Panes' },
  { id: 172796, es: 'Pan de hamburguesa / pancho', aliases: ['pan de pancho', 'pan hamburguesa'], state: 'listo', match: 'exact', cat: 'Panes' },
  { id: 174987, es: 'Medialuna de manteca (equivalente: croissant de manteca)', aliases: ['medialuna', 'medialunas', 'croissant'], state: 'listo', match: 'approx', note: 'USDA no tiene medialunas argentinas; se usa "Croissants, butter". Las medialunas de grasa o con almíbar pueden diferir.', cat: 'Panes' },
  { id: 172746, es: 'Galletitas de agua (tipo saladas)', aliases: ['galletitas de agua', 'crackers'], state: 'listo', match: 'approx', note: 'Equivalente USDA "Crackers, saltines". Las marcas argentinas varían: preferí escanear el paquete.', cat: 'Panes' },

  // Carnes, huevos y pescados
  { id: 2708711, es: 'Empanada de carne', aliases: ['empanada', 'empanadas'], state: 'cocido', match: 'approx', note: 'Registro USDA FNDDS "Empanada, beef". La receta, la masa y la cocción (horno o frita) cambian mucho el valor.', cat: 'Comidas' },
  { id: 2708713, es: 'Empanada de pollo', aliases: ['empanada', 'empanadas'], state: 'cocido', match: 'approx', note: 'Registro USDA FNDDS "Empanada, chicken". Puede diferir de la receta argentina.', cat: 'Comidas' },
  { id: 2708710, es: 'Empanada sin carne (verdura / queso)', aliases: ['empanada', 'empanadas', 'humita'], state: 'cocido', match: 'approx', note: 'Registro USDA FNDDS "Empanada, no meat".', cat: 'Comidas' },
  { id: 2706089, es: 'Milanesa de pollo (equivalente: filet de pollo empanado)', aliases: ['milanesa', 'milanesas', 'milanesa de pollo', 'suprema'], state: 'cocido', match: 'approx', note: 'USDA no tiene milanesa argentina; se usa "Chicken fillet, breaded". Para milanesa de carne, cargala como receta o escaneá el envase.', cat: 'Comidas' },
  { id: 171477, es: 'Pechuga de pollo asada (sin piel)', aliases: ['pollo', 'pechuga'], state: 'cocido', match: 'exact', cat: 'Carnes' },
  { id: 172388, es: 'Muslo de pollo asado (sin piel)', aliases: ['pollo', 'muslo', 'pata muslo'], state: 'cocido', match: 'exact', cat: 'Carnes' },
  { id: 168677, es: 'Asado de tira / costilla vacuna asada (carne y grasa)', aliases: ['asado', 'tira de asado', 'costilla'], state: 'cocido', match: 'approx', note: 'Equivalente USDA "Beef, rib, whole (ribs 6-12), lean and fat, cooked, roasted". El corte y la grasa del asado argentino varían.', cat: 'Carnes' },
  { id: 168611, es: 'Vacío / bife magro a la parrilla', aliases: ['vacio', 'bife', 'carne', 'entraña'], state: 'cocido', match: 'approx', note: 'Equivalente USDA "Beef, flank, steak, lean only, broiled".', cat: 'Carnes' },
  { id: 174036, es: 'Carne picada común (80/20) cruda', aliases: ['carne picada', 'picada'], state: 'crudo', match: 'exact', cat: 'Carnes' },
  { id: 171797, es: 'Hamburguesa de carne (80/20) cocida', aliases: ['hamburguesa'], state: 'cocido', match: 'exact', cat: 'Carnes' },
  { id: 168233, es: 'Bondiola / lomo de cerdo asado (magro)', aliases: ['cerdo', 'bondiola', 'lomo de cerdo'], state: 'cocido', match: 'approx', note: 'Equivalente USDA "Pork, fresh, loin, lean only, roasted".', cat: 'Carnes' },
  { id: 173859, es: 'Chorizo de cerdo crudo', aliases: ['chorizo', 'choripan'], state: 'crudo', match: 'approx', note: 'Registro USDA "Sausage, pork, chorizo, raw". El chorizo parrillero argentino puede diferir.', cat: 'Carnes' },
  { id: 171618, es: 'Morcilla', aliases: ['morcilla'], state: 'listo', match: 'approx', note: 'Registro USDA "Blood sausage".', cat: 'Carnes' },
  { id: 173864, es: 'Jamón cocido en fetas', aliases: ['jamon', 'jamón cocido'], state: 'listo', match: 'exact', cat: 'Carnes' },
  { id: 171287, es: 'Huevo entero crudo', aliases: ['huevo', 'huevos'], state: 'crudo', match: 'exact', cat: 'Huevos' },
  { id: 173424, es: 'Huevo duro', aliases: ['huevo', 'huevo duro'], state: 'cocido', match: 'exact', cat: 'Huevos' },
  { id: 171956, es: 'Merluza / pescado blanco cocido (equivalente: bacalao)', aliases: ['merluza', 'pescado', 'filet de merluza'], state: 'cocido', match: 'approx', note: 'USDA no tiene merluza; se usa "Fish, cod, Atlantic, cooked, dry heat".', cat: 'Pescados' },
  { id: 175168, es: 'Salmón rosado de criadero cocido', aliases: ['salmon', 'salmón'], state: 'cocido', match: 'exact', cat: 'Pescados' },

  // Lácteos
  { id: 171265, es: 'Leche entera', aliases: ['leche'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 171267, es: 'Leche parcialmente descremada (2%)', aliases: ['leche', 'leche descremada'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 171269, es: 'Leche descremada', aliases: ['leche', 'leche descremada'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 171284, es: 'Yogur natural entero', aliases: ['yogur', 'yogurt'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 171285, es: 'Yogur bebible / frutado descremado', aliases: ['yogur', 'yogurt'], state: 'listo', match: 'approx', note: 'Registro USDA "Yogurt, fruit, low fat". Las marcas varían: preferí escanear el envase.', cat: 'Lácteos' },
  { id: 173461, es: 'Dulce de leche', aliases: ['dulce de leche'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 170845, es: 'Queso mozzarella', aliases: ['queso', 'muzzarella', 'mozzarella'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 170850, es: 'Queso provolone', aliases: ['provoleta', 'queso', 'provolone'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 171247, es: 'Queso rallado tipo parmesano', aliases: ['queso rallado', 'parmesano'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 170851, es: 'Ricota entera', aliases: ['ricota', 'ricotta'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 173418, es: 'Queso crema', aliases: ['queso crema', 'queso untable'], state: 'listo', match: 'exact', cat: 'Lácteos' },
  { id: 173410, es: 'Manteca', aliases: ['manteca', 'mantequilla'], state: 'listo', match: 'exact', cat: 'Grasas' },

  // Frutas
  { id: 173944, es: 'Banana', aliases: ['banana', 'platano'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 171688, es: 'Manzana con cáscara', aliases: ['manzana'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 169097, es: 'Naranja', aliases: ['naranja'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 169105, es: 'Mandarina', aliases: ['mandarina'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 169118, es: 'Pera', aliases: ['pera'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 169928, es: 'Durazno', aliases: ['durazno', 'melocoton'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 174683, es: 'Uvas', aliases: ['uva', 'uvas'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 167762, es: 'Frutillas', aliases: ['frutilla', 'frutillas', 'fresa'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 171706, es: 'Palta', aliases: ['palta', 'aguacate'], state: 'crudo', match: 'exact', cat: 'Frutas' },
  { id: 168163, es: 'Membrillo (fruta cruda)', aliases: ['membrillo'], state: 'crudo', match: 'exact', note: 'Es la fruta cruda, no el dulce de membrillo.', cat: 'Frutas' },

  // Verduras y legumbres
  { id: 170457, es: 'Tomate', aliases: ['tomate'], state: 'crudo', match: 'exact', cat: 'Verduras' },
  { id: 169249, es: 'Lechuga', aliases: ['lechuga', 'ensalada'], state: 'crudo', match: 'exact', cat: 'Verduras' },
  { id: 170393, es: 'Zanahoria', aliases: ['zanahoria'], state: 'crudo', match: 'exact', cat: 'Verduras' },
  { id: 170000, es: 'Cebolla', aliases: ['cebolla'], state: 'crudo', match: 'exact', cat: 'Verduras' },
  { id: 168462, es: 'Espinaca', aliases: ['espinaca'], state: 'crudo', match: 'exact', cat: 'Verduras' },
  { id: 170026, es: 'Papa cruda con piel', aliases: ['papa', 'papas', 'patata'], state: 'crudo', match: 'exact', cat: 'Verduras' },
  { id: 170440, es: 'Papa hervida sin piel', aliases: ['papa', 'papas', 'pure'], state: 'cocido', match: 'exact', cat: 'Verduras' },
  { id: 169264, es: 'Papas fritas (congeladas, al horno)', aliases: ['papas fritas'], state: 'cocido', match: 'approx', note: 'Registro USDA de papas congeladas horneadas; las papas fritas en aceite tienen más grasa.', cat: 'Verduras' },
  { id: 169296, es: 'Calabaza (anco) al horno', aliases: ['calabaza', 'zapallo', 'anco'], state: 'cocido', match: 'exact', cat: 'Verduras' },
  { id: 168449, es: 'Zapallo hervido', aliases: ['zapallo', 'calabaza'], state: 'cocido', match: 'exact', cat: 'Verduras' },
  { id: 168464, es: 'Zapallito / zucchini crudo', aliases: ['zapallito', 'zucchini'], state: 'crudo', match: 'approx', note: 'Registro USDA "Squash, summer, crookneck and straightneck, raw".', cat: 'Verduras' },
  { id: 169999, es: 'Choclo amarillo hervido', aliases: ['choclo', 'maiz'], state: 'cocido', match: 'exact', cat: 'Verduras' },
  { id: 172421, es: 'Lentejas cocidas', aliases: ['lentejas', 'guiso de lentejas'], state: 'cocido', match: 'exact', cat: 'Legumbres' },
  { id: 173757, es: 'Garbanzos cocidos', aliases: ['garbanzos'], state: 'cocido', match: 'exact', cat: 'Legumbres' },
  { id: 173735, es: 'Porotos negros cocidos', aliases: ['porotos'], state: 'cocido', match: 'exact', cat: 'Legumbres' },

  // Grasas, dulces y otros
  { id: 171413, es: 'Aceite de oliva', aliases: ['aceite', 'oliva'], state: 'listo', match: 'exact', cat: 'Grasas' },
  { id: 172338, es: 'Aceite de girasol alto oleico', aliases: ['aceite', 'girasol'], state: 'listo', match: 'exact', cat: 'Grasas' },
  { id: 171009, es: 'Mayonesa', aliases: ['mayonesa'], state: 'listo', match: 'exact', cat: 'Grasas' },
  { id: 169655, es: 'Azúcar', aliases: ['azucar'], state: 'listo', match: 'exact', cat: 'Dulces' },
  { id: 169640, es: 'Miel', aliases: ['miel'], state: 'listo', match: 'exact', cat: 'Dulces' },
  { id: 169641, es: 'Mermelada', aliases: ['mermelada', 'dulce'], state: 'listo', match: 'exact', cat: 'Dulces' },
  { id: 2707963, es: 'Galletitas rellenas tipo sándwich', aliases: ['galletitas', 'alfajor', 'galletitas rellenas'], state: 'listo', match: 'approx', note: 'USDA no tiene alfajores; registro "Cookie, sandwich-type". Escaneá el envase para datos exactos.', cat: 'Dulces' },
  { id: 172470, es: 'Pasta de maní', aliases: ['mani', 'mantequilla de mani'], state: 'listo', match: 'exact', cat: 'Frutos secos' },
  { id: 173806, es: 'Maní tostado sin sal', aliases: ['mani'], state: 'listo', match: 'exact', cat: 'Frutos secos' },
  { id: 170567, es: 'Almendras', aliases: ['almendra', 'almendras'], state: 'listo', match: 'exact', cat: 'Frutos secos' },
  { id: 170187, es: 'Nueces', aliases: ['nuez', 'nueces'], state: 'listo', match: 'exact', cat: 'Frutos secos' },
  { id: 2708616, es: 'Pizza de muzzarella (de pizzería)', aliases: ['pizza', 'muzza'], state: 'cocido', match: 'approx', note: 'Registro USDA FNDDS "Pizza, cheese, from restaurant, medium crust". La pizza argentina suele llevar más queso.', cat: 'Comidas' },

  // Bebidas
  { id: 2710502, es: 'Mate cebado (yerba, sin azúcar)', aliases: ['mate', 'yerba', 'yerba mate'], state: 'listo', match: 'approx', note: 'USDA no tiene yerba mate; se usa "Tea, hot, herbal". El aporte energético del mate amargo es muy bajo, pero el valor es aproximado.', cat: 'Bebidas' },
  { id: 2710375, es: 'Café de filtro', aliases: ['cafe', 'café'], state: 'listo', match: 'exact', cat: 'Bebidas' },
  { id: 2710384, es: 'Café con leche', aliases: ['cafe con leche'], state: 'listo', match: 'exact', cat: 'Bebidas' },
  { id: 2710488, es: 'Té negro', aliases: ['te', 'té'], state: 'listo', match: 'exact', cat: 'Bebidas' },
  { id: 169098, es: 'Jugo de naranja exprimido', aliases: ['jugo', 'jugo de naranja'], state: 'listo', match: 'exact', cat: 'Bebidas' },
  { id: 174852, es: 'Gaseosa cola común', aliases: ['gaseosa', 'cola'], state: 'listo', match: 'exact', cat: 'Bebidas' },
  { id: 173190, es: 'Vino tinto', aliases: ['vino'], state: 'listo', match: 'exact', cat: 'Bebidas' },
  { id: 168746, es: 'Cerveza común', aliases: ['cerveza', 'birra'], state: 'listo', match: 'exact', cat: 'Bebidas' },
  { id: 173647, es: 'Agua', aliases: ['agua'], state: 'listo', match: 'exact', cat: 'Bebidas' },
];
