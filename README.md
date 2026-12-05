# NUTRICA — Medí tu salud

Registro de alimentación con datos nutricionales reales: buscás lo que comiste, indicás los gramos y NUTRICA calcula energía, proteínas, carbohidratos, grasas y fibra con la fuente a la vista. Funciona sin conexión y no tiene costos: no hay servidores propios, cuentas ni suscripciones.

- **App web instalable (iPhone y Android):** https://facundoalembriozzo-blip.github.io/nutrica/
- **APK de Android:** https://github.com/facundoalembriozzo-blip/nutrica/releases/latest

## Qué hace

| Área | Detalle |
|---|---|
| Inicio | Saludo, fecha, kcal consumidas contra el objetivo, macros y fibra, resumen por comida |
| Búsqueda | Base local de 89 alimentos genéricos (USDA, sin conexión) + Open Food Facts (productos y marcas, prioriza Argentina) + USDA FoodData Central. Debounce de 450 ms y caché de 24 h |
| Registro | Desayuno, almuerzo, merienda, cena y snack. Editar, borrar y duplicar. Gramos, ml (solo con densidad conocida) o porciones caseras |
| Escáner | Códigos EAN/UPC con la cámara. Android: Expo Camera. Web/iPhone: BarcodeDetector nativo o ZXing (WebAssembly) servido desde la propia app |
| Recetas | Suma de ingredientes y división por el **peso final cocido**. Si no se pesa, se usa el peso crudo y se marca como aproximado |
| Alimentos propios | Valores por 100 g/ml o por porción (se normalizan). Los campos vacíos quedan "sin dato" |
| Foto del plato | Sin IA paga: se cargan los ingredientes a mano, se marca como **estimación** y hay que confirmarla |
| Objetivos | Opcionales, definidos por la persona; la app aclara que no son una prescripción médica |
| Historial | Calendario, semana, promedios (solo días con registros), gráficos |
| Recordatorios | Notificaciones locales programadas (Android). En la web, avisos mientras la app está abierta y Web Push opcional (ver `docs/NOTIFICACIONES.md`) |
| Datos | Todo queda en el dispositivo (SQLite / IndexedDB). Exportar a JSON y borrar todo |

## Reglas nutricionales

- Nutriente consumido = valor por 100 × cantidad / 100. Precisión completa internamente; se redondea solo al mostrar.
- Un dato faltante **no es cero**: se muestra "s/d" y los totales informan cuántos registros no lo tenían.
- g ≠ ml: solo se convierte con densidad conocida (de la fuente).
- Crudo y cocido son alimentos distintos; cada marca es un producto distinto.
- Cada registro guarda una **copia** de la composición usada, así el historial no cambia si la fuente se actualiza.
- Calidad visible: producto específico (Open Food Facts), base genérica (USDA), creado por vos, estimación.

## Tecnología

Expo SDK 58 · React Native 0.88 · Expo Router · TypeScript estricto · expo-sqlite (nativo) / sql.js + IndexedDB (web) · expo-notifications · expo-camera · react-native-svg.

```
src/domain/   motor nutricional, unidades, recetas, fechas, objetivos (puro, con tests)
src/data/     base de datos (mismo SQL en nativo y web), repositorio, semilla USDA
src/api/      Open Food Facts y USDA FoodData Central
src/services/ búsqueda, notificaciones, PWA, exportación
src/ui/       sistema visual (Fraunces + DM Sans + DM Mono)
src/app/      pantallas (Expo Router)
scripts/      semilla, marca, PWA, compilación Android
tests/        unit (motor, recetas, persistencia, notificaciones, APIs) y live (APIs reales)
```

## Comandos

```bash
npm install
npm run web            # desarrollo web
npm test               # 44 pruebas unitarias
npm run test:live      # pruebas contra Open Food Facts y USDA reales
npm run typecheck && npm run lint
npm run build:web      # PWA en dist/ (base /nutrica/)
node scripts/web/serve.mjs   # sirve dist en http://localhost:8090/nutrica/
bash scripts/android/build.sh  # APK + AAB locales (JDK 17 + Android SDK/NDK)
```

## Android sin pagar

`scripts/android/build.sh` compila localmente con Gradle (sin EAS). El APK queda firmado con la **clave de depuración**, válido para instalar directamente (no para Play Store). Para publicar en Google Play (registro único de USD 25, opcional) hay que generar una clave de subida propia:

```bash
keytool -genkeypair -v -keystore nutrica-upload.jks -alias nutrica -keyalg RSA -keysize 2048 -validity 10000
```

y configurarla en `android/app/build.gradle` (`signingConfigs.release`). Esa clave no se guarda en el repositorio.

## Fuentes y licencias de datos

- Open Food Facts — base colaborativa, licencia ODbL; imágenes CC BY-SA. https://world.openfoodfacts.org
- USDA FoodData Central — dominio público (CC0). https://fdc.nal.usda.gov
- Tipografías Fraunces, DM Sans y DM Mono — SIL Open Font License.

NUTRICA es una herramienta de registro. No reemplaza el consejo de profesionales de la salud.
