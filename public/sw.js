/* NUTRICA — Service Worker: funcionamiento sin conexión y notificaciones. */
const VERSION = '__NUTRICA_VERSION__';
const PRECACHE = /*__PRECACHE__*/[];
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
