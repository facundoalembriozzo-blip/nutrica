/* NUTRICA — Service Worker: funcionamiento sin conexión y notificaciones. */
const VERSION = 'd1b5367c1a83';
const PRECACHE = ["","assets/node_modules/@expo-google-fonts/dm-mono/400Regular/DMMono_400Regular.cb9880dcf9a05f61aa6aa7356a649bd2.ttf","assets/node_modules/@expo-google-fonts/dm-mono/500Medium/DMMono_500Medium.9471d48e180ae37ead56e619929a5a37.ttf","assets/node_modules/@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.74f9bb7405caec741a24db735b2c5733.ttf","assets/node_modules/@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.7da0c1626a365ce0164d2ae4ebb0573b.ttf","assets/node_modules/@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.7a6c1a2c6196d4d0e617b57adb997b3b.ttf","assets/node_modules/@expo-google-fonts/fraunces/500Medium_Italic/Fraunces_500Medium_Italic.0f15c5ff3dbf7b54423fe98d18069ab2.ttf","assets/node_modules/@expo-google-fonts/fraunces/600SemiBold/Fraunces_600SemiBold.e995588822b0867215ce518a9a79175b.ttf","assets/node_modules/@expo-google-fonts/fraunces/800ExtraBold/Fraunces_800ExtraBold.1fca6eacc1fd7d8bb65c1b3c881d057a.ttf","assets/node_modules/expo-router/assets/arrow_down.017bc6ba3fc25503e5eb5e53826d48a8.png","assets/node_modules/expo-router/assets/error.d1ea1496f9057eb392d5bbf3732a61b7.png","assets/node_modules/expo-router/assets/file.19eeb73b9593a38f8e9f418337fc7d10.png","assets/node_modules/expo-router/assets/forward.d8b800c443b8972542883e0b9de2bdc6.png","assets/node_modules/expo-router/assets/pkg.ab19f4cbc543357183a20571f68380a3.png","assets/node_modules/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","assets/node_modules/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","assets/node_modules/expo-router/assets/react-navigation/elements/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png","assets/node_modules/expo-router/assets/sitemap.412dd9275b6b48ad28f5e3d81bb1f626.png","assets/node_modules/expo-router/assets/unmatched.20e71bdf79e3a97bf55fd9e164041578.png","favicon.ico","icons/apple-touch-icon.png","icons/badge-96.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","index.html","manifest.json","metadata.json","vendor/barcode-ponyfill.js","vendor/sql-wasm.js","vendor/sql-wasm.wasm","vendor/zxing_reader.wasm","_expo/static/js/web/agregar-124345eef2dc72782c430c9939603d60.js","_expo/static/js/web/alimento-4fe2c1cd87fa34ffd4558e87761260b0.js","_expo/static/js/web/alimento-nuevo-2f934ae2f18aae62715073ea6a1fb885.js","_expo/static/js/web/diario-ee6f4f7276a0879d1578b5e9b1afba4d.js","_expo/static/js/web/entry-570ce9e0ab799052931990f25efea7ad.js","_expo/static/js/web/escanear-b192c5f29bcba3104ca6635f9672848a.js","_expo/static/js/web/escanear-dc1dbd9303015792118da8ca179b66ad.js","_expo/static/js/web/foto-a2c52f88a74e0b94d5e84ac030eb2b74.js","_expo/static/js/web/fuentes-1f131a634599e035c34588fa7fe6f116.js","_expo/static/js/web/historial-a41ae36e7bb3084f8a522c3e889629e7.js","_expo/static/js/web/index-7685d48fc41af18e0f35d4f6d4847a0d.js","_expo/static/js/web/index-7e02b28dfdf25ae73c3af65e18513d0f.js","_expo/static/js/web/objetivos-198b3ddbbfd8a404a175296db186b9a9.js","_expo/static/js/web/perfil-ad8c582426cfd80baa0e341756f9a27a.js","_expo/static/js/web/receta-94d771fc6a172ae5c3896b9660b9e4f0.js","_expo/static/js/web/recordatorios-9bf557bf60e78db3ebd5faa10b7f0075.js","_expo/static/js/web/_layout-1b53ec822aecb51972bd587d3a769f55.js","_expo/static/js/web/_layout-6393b8023c0e08468fcde3acd158ffa9.js","_expo/static/js/web/__common-f912b70c01d692690780df9b0c5adbbd.js","_expo/static/js/web/__expo-metro-runtime-58e8f654586b3f72ac39054d221562bd.js"];
const CACHE = `nutrica-${VERSION}`;
const BASE = new URL('./', self.location).pathname; // p. ej. /nutrica/

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((p) => BASE + p))).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('nutrica-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Las APIs externas (Open Food Facts, USDA) no se cachean aquí: la app guarda sus propios resultados en IndexedDB.
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;

  // Navegación: red primero, y sin conexión la app (SPA) desde la caché.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match(BASE + 'index.html', { ignoreSearch: true }).then((r) => r || caches.match(BASE))),
    );
    return;
  }
  // Recursos estáticos: caché primero, y lo nuevo se guarda.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    })),
  );
});

// Web Push (requiere servidor propio configurado; ver docs/NOTIFICACIONES.md)
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: 'NUTRICA', body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(data.title || 'NUTRICA', {
    body: data.body || 'Es un buen momento para registrar lo que comiste.',
    icon: BASE + 'icons/icon-192.png',
    badge: BASE + 'icons/badge-96.png',
    tag: data.tag || 'nutrica',
    data: { url: data.url || BASE },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || BASE;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.includes(BASE) && 'focus' in c) { c.navigate(target).catch(() => undefined); return c.focus(); }
    return self.clients.openWindow(target);
  }));
});
