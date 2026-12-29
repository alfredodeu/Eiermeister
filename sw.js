const CACHE = 'eiermeister-v5';
const ASSETS = ['./', './index.html', './manifest.json', './icon.svg', './fonts/outfit-latin.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    // Nur eigene Caches: unter github.io teilen sich alle Pages-Projekte den Speicher
    Promise.all(keys.filter(k => k.startsWith('eiermeister-') && k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;

  // HTML / Navigationen: IMMER zuerst Netzwerk → frische Version.
  // Cache dient nur als Offline-Fallback. Verhindert „alte Seite klebt fest".
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(
      fetch(req)
        .then(res => {
          if (!res.ok) {
            return caches.match(req)
              .then(c => c || caches.match('./index.html'))
              .then(c => c || res);
          }
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then(c => c || caches.match('./index.html')))
    );
    return;
  }

  // Übrige Assets: Cache-First (schnell, offline-fähig)
  e.respondWith(caches.match(req).then(cached => cached || fetch(req)));
});
