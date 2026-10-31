/* Zakaria AI v132: cache-only static app shell. Never cache personal data, requests, or API responses. */
const CACHE = 'zakaria-static-offline-v132';
const ASSETS = ['./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('zakaria-static-offline-') && k !== CACHE).map(k => caches.delete(k)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  if (!u.pathname.startsWith(scope.pathname)) return;
  if (req.mode === 'navigate') {
    const home = new URL('./index.html', scope).pathname;
    if (u.pathname !== home && u.pathname !== scope.pathname) return;
    event.respondWith(fetch(req).then(resp => resp.ok ? resp : Promise.reject(new Error('HTTP '+resp.status)))
      .catch(() => caches.open(CACHE).then(cache => cache.match('./index.html')).then(resp => resp || Response.error())));
    return;
  }
  const local = new URL(req.url);
  const allowed = ASSETS.map(asset => new URL(asset, scope).pathname);
  if (allowed.includes(local.pathname)) {
    event.respondWith(caches.match(req).then(cached => cached || fetch(req)));
  }
});
