const version="607bdc35cea85d";
const assets=[
  "index.html",
  "favicon.ico",
  "favicon-96.png",
  "ready.svg",
  "apple-touch-icon.png",
  "manifest.webmanifest?v=ac70c113938f34",
  "style.css?v=9",
  "game-upgrades.css?v=20261227-3",
  "gokspellen.css?v=4",
  "responsive.css?v=8",
  "festival.css?v=20261228-1",
  "release.css?v=33bb7827f3ee36",
  "menu.css?v=3",
  "spotlight.css?v=8cabdae496b5a2",
  "speelveld.css?v=47cc9d18e4bfb3",
  "tafel.css?v=453df2a57ce95e",
  "slokkenrit.css?v=8",
  "race.css?v=0377d4252ca861",
  "race-controls.css?v=7",
  "party.svg",
  "purify.min.js",
  "release-config.js?v=1",
  "data-basis.js?v=9",
  "vmr-vragen.js?v=e97c14343a9e",
  "truth-or-dare.js?v=rc1",
  "woordspellen.js?v=1797416478623",
  "wie-charades-booimit.js?v=1797416478623",
  "triviant-weetjes.js?v=1797416478623",
  "games-party.js?v=8",
  "gokspellen.js?v=4",
  "games-board.js?v=9",
  "room-sync.js?v=9",
  "quiz-themas.js?v=rc2",
  "quiz-game.js?v=5",
  "games-extra.js?v=5",
  "motion-controls.js?v=20261218-2",
  "race-circuits.js?v=7",
  "neon-race-art.js?v=e5e78c8a815f7d",
  "race-controls.js?v=7",
  "kart-race.js?v=7",
  "weetjes-bank.js?v=20261226-11",
  "game-upgrades.js?v=4",
  "game-upgrades-ui.js?v=5",
  "menu.js?v=008ff982098834",
  "spotlight.js?v=3e5ff30cf14744",
  "library.js?v=5",
  "festival.js?v=5",
  "festival-party.js?v=1",
  "festival-draw.js?v=1",
  "kaarttafel.js?v=8",
  "slokkenrit.js?v=8",
  "festival-board.js?v=5",
  "uitslag.js?v=5",
  "minigolf.js?v=4",
  "speelveld.js?v=5",
  "app.js?v=7",
  "release.js?v=1",
  "tijdbom.webp",
  "vonk.svg",
  "minigolf.webp",
  "ready-192.png",
  "ready-512.png",
  "ready-maskable.png",
  "fredoka-latin-wght-normal.woff2",
  "nunito-latin-wght-normal.woff2",
  "circuit-0.webp",
  "circuit-1.webp",
  "circuit-2.webp",
  "circuit-3.webp",
  "circuit-4.webp",
  "circuit-5.webp",
  "circuit-6.webp",
  "circuit-7.webp",
  "jungle.webp",
  "karts.webp",
  "kust.webp",
  "kwartet-1.webp",
  "kwartet-2.webp",
  "nacht.webp",
  "rif.webp",
  "rijders.webp",
  "set-1.webp",
  "set-2.webp",
  "set-3.webp",
  "set-4.webp",
  "vonken.svg"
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
