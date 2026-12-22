const version="90e88591b23d8d";
const assets=[
  "index.html",
  "favicon.ico",
  "assets/favicon-96.png",
  "assets/ready.svg",
  "assets/apple-touch-icon.png",
  "manifest.webmanifest",
  "style.css?v=rc1",
  "game-upgrades.css?v=20261227-3",
  "gokspellen.css?v=20261228-1",
  "responsive.css?v=20261228-1",
  "festival.css?v=20261228-1",
  "release.css?v=1",
  "assets/party.svg",
  "assets/dompurify/purify.min.js",
  "release-config.js?v=1",
  "data-basis.js?v=rc1",
  "vmr-grappig.js?v=1797416766566",
  "vmr-normaal.js?v=1797416766566",
  "vmr-spicy.js?v=rc1",
  "vmr-extreem.js?v=rc1",
  "vmr-nooit.js?v=20261224-1",
  "vmr-overig.js?v=1797416766566",
  "vmr-aanvulling.js?v=20261225-2",
  "vmr-themas.js?v=1",
  "truth-or-dare.js?v=rc1",
  "woordspellen.js?v=1797416478623",
  "wie-charades-booimit.js?v=1797416478623",
  "triviant-weetjes.js?v=1797416478623",
  "games-party.js?v=rc1",
  "gokspellen.js?v=20261228-1",
  "games-board.js?v=20261227-3",
  "room-sync.js?v=rc1",
  "quiz-themas.js?v=20261225-fix10",
  "quiz-game.js?v=20261225-fix10",
  "games-extra.js?v=rc1",
  "motion-controls.js?v=20261218-2",
  "neon-race-art.js?v=20261226-11",
  "kart-race.js?v=20261226-11",
  "weetjes-bank.js?v=20261226-11",
  "game-upgrades.js?v=20261227-3",
  "game-upgrades-ui.js?v=rc1",
  "library.js?v=rc1",
  "festival.js?v=1",
  "festival-party.js?v=1",
  "festival-draw.js?v=1",
  "festival-board.js?v=1",
  "minigolf.js?v=rc1",
  "app.js?v=rc1",
  "release.js?v=1",
  "assets/ready-192.png",
  "assets/ready-512.png",
  "assets/ready-maskable.png",
  "assets/fredoka/fredoka-latin-wght-normal.woff2",
  "assets/nunito/nunito-latin-wght-normal.woff2"
];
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
