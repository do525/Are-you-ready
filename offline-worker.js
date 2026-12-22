// De bouwstap voegt de versie en bestandenlijst van deze release toe.
const prefix = 'ready-' + self.registration.scope + '-';
const name = prefix + version;
const home = new URL('./index.html', self.registration.scope).href;
const files = new Set(assets.map(path => new URL(path, self.registration.scope).href));
const root = new URL('./', self.registration.scope).pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache =>
    cache.addAll(Array.from(files, url => new Request(url, {cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== name);
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isHome = request.mode === 'navigate' && (url.pathname === root || url.pathname === root + 'index.html');
  // Gebruik ook voor een kamercode alleen de algemene startpagina uit de cache.
  const key = isHome ? home : url.href;
  if (!files.has(key)) return;
  event.respondWith(caches.open(name).then(async cache => (await cache.match(key)) || fetch(request)));
});
