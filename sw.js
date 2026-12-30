// Guarda la app en el teléfono para que abra sin conexión.
const CACHE = 'compras-v1';
const FILES = [
  './',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
const isLocal = self.location.hostname === 'localhost';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('compras-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  const update = fetch(request, { cache: 'no-cache' }).then(async (response) => {
    if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
    return response;
  });
  const cached = () => caches.match(request, { ignoreSearch: true });

  if (isLocal) {
    // En desarrollo, primero la red: los cambios se ven al recargar.
    event.respondWith(update.catch(async () => (await cached()) ?? Response.error()));
  } else {
    // Publicada, abre al instante desde el teléfono y se actualiza para la próxima vez.
    event.waitUntil(update.catch(() => {}));
    event.respondWith(cached().then((response) => response ?? update));
  }
});
