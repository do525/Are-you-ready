const version="fabd255c5d033d";
const assets=[
  "index.html",
  "favicon.ico",
  "assets/favicon-96.png",
  "assets/ready.svg",
  "assets/apple-touch-icon.png",
  "manifest.webmanifest",
  "style.css?v=9",
  "game-upgrades.css?v=20261227-3",
  "gokspellen.css?v=4",
  "responsive.css?v=8",
  "festival.css?v=20261228-1",
  "release.css?v=2",
  "layouts/menu.css?v=3",
  "spotlight.css?v=3",
  "speelveld.css?v=4",
  "tafel.css?v=5",
  "slokkenrit.css?v=8",
  "race.css?v=7",
  "race-controls.css?v=7",
  "assets/party.svg",
  "assets/dompurify/purify.min.js",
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
  "neon-race-art.js?v=7",
  "race-controls.js?v=7",
  "kart-race.js?v=7",
  "weetjes-bank.js?v=20261226-11",
  "game-upgrades.js?v=4",
  "game-upgrades-ui.js?v=5",
  "layouts/menu.js?v=3",
  "spotlight.js?v=8",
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
  "layouts/tijdbom.webp",
  "layouts/vonk.svg",
  "layouts/minigolf.webp",
  "assets/ready-192.png",
  "assets/ready-512.png",
  "assets/ready-maskable.png",
  "assets/fredoka/fredoka-latin-wght-normal.woff2",
  "assets/nunito/nunito-latin-wght-normal.woff2",
  "assets/spotlight/circuit-0.webp",
  "assets/spotlight/circuit-1.webp",
  "assets/spotlight/circuit-2.webp",
  "assets/spotlight/circuit-3.webp",
  "assets/spotlight/circuit-4.webp",
  "assets/spotlight/circuit-5.webp",
  "assets/spotlight/circuit-6.webp",
  "assets/spotlight/circuit-7.webp",
  "assets/spotlight/jungle.webp",
  "assets/spotlight/karts.webp",
  "assets/spotlight/kust.webp",
  "assets/spotlight/kwartet-1.webp",
  "assets/spotlight/kwartet-2.webp",
  "assets/spotlight/nacht.webp",
  "assets/spotlight/rif.webp",
  "assets/spotlight/rijders.webp",
  "assets/spotlight/set-1.webp",
  "assets/spotlight/set-2.webp",
  "assets/spotlight/set-3.webp",
  "assets/spotlight/set-4.webp",
  "assets/spotlight/vonken.svg"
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
