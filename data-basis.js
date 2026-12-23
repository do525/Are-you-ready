/* =========================
   js/data-basis.js
   Basisstructuur, speldefinities, state en lege containers
   ========================= */
function validPlayerName(name) {
  return typeof name === 'string' && name.trim().length > 0 && name.length <= 16 &&
    !/[<>"'&`\\\u0000-\u001f\u007f]/.test(name);
}
function partyText(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'", '&#39;');
}
function playerAvatarForName(name, fallback = '🦁') {
  return String(name ?? '').trim().toLowerCase() === 'do' ? '🤓' : fallback;
}

const AVATARS = [
  "🦁", "🦊", "🐼", "🐸", "🐯", "🦄", "🐙", "🐲", "🐺", "🐨",
  "🐵", "🐷", "🐮", "🐧", "🦉", "🦈", "🦖", "🤖", "👻", "👽",
  "🤠", "🥷", "🧙‍♂️", "🦸‍♀️", "🐶", "🐱", "🐹", "🐰", "🐻", "🦅"
];

const state = {
  currentGameId: 'pimpampet',
  mode: 'punten',
  players: [
    { name: 'Speler 1', avatar: '🦁', score: 0 },
    { name: 'Speler 2', avatar: '🦊', score: 0 }
  ],
  turnIndex: 0,
  selectedAvatar: '🦁',
  soundOn: true,
  usedItems: {},
  vmrSelectedCats: ['grappigeVragen', 'normaleVragen', 'dilemmas'],
  customNooitHebIkOoit: [],
  verbodenDiff: 'normaal',
  booimitVariant: 'snelOpnoemen',
  customQuestions: {},
  raadjeCatId: 'partyMix',
  raadjeCustomSlots: [
    'Neem 2 slokken', 'Deel 3 slokken uit', 'Doe 10 push-ups', 'Spreek met accent',
    'Laat laatste foto zien', 'Iedereen drinkt!', 'Wissel met buur', 'Vrije keuze!'
  ]
};

const VMR_POOL = {};
const DATA_POOLS = {};
let WEETJES_300 = [];

const GAME_ART = {
  kartRace: `<svg viewBox="0 0 200 200"><path d="M22 150 L83 50 L117 50 L178 150Z" fill="#30334a" stroke="#00f5d4" stroke-width="5"/><path d="M100 58V145" stroke="#fee440" stroke-width="5" stroke-dasharray="12 9"/><rect x="51" y="113" width="98" height="39" rx="15" fill="#ff2a85"/><circle cx="100" cy="109" r="20" fill="#fee440"/><path d="M48 132h15v24H48zm89 0h15v24h-15z" fill="#151827"/></svg>`,
  kartRace: `<svg viewBox="0 0 200 200"><path d="M22 150 L83 50 L117 50 L178 150Z" fill="#30334a" stroke="#00f5d4" stroke-width="5"/><path d="M100 58V145" stroke="#fee440" stroke-width="5" stroke-dasharray="12 9"/><rect x="51" y="113" width="98" height="39" rx="15" fill="#ff2a85"/><circle cx="100" cy="109" r="20" fill="#fee440"/><path d="M48 132h15v24H48zm89 0h15v24h-15z" fill="#151827"/></svg>`,
  pimpampet: `<svg viewBox="0 0 200 200"><circle cx="100" cy="104" r="78" fill="#181b30" stroke="#00f5d4" stroke-width="8"/><text x="100" y="119" text-anchor="middle" fill="#fee440" font-family="Fredoka" font-size="44" font-weight="700">A-Z</text></svg>`,
  truthOrDare: `<svg viewBox="0 0 200 200"><rect x="30" y="38" width="80" height="114" rx="18" fill="#00f5d4" transform="rotate(-12 70 95)"/><text x="66" y="106" text-anchor="middle" fill="#09090f" font-family="Fredoka" font-size="42" font-weight="700">T</text><rect x="90" y="44" width="80" height="114" rx="18" fill="#ff2a85" transform="rotate(11 130 101)"/><text x="134" y="113" text-anchor="middle" fill="#fff" font-family="Fredoka" font-size="42" font-weight="700">D</text></svg>`,
  vraagMaarRaak: `<svg viewBox="0 0 200 200"><rect x="40" y="30" width="120" height="140" rx="24" fill="#2a1c4a" stroke="#ff2a85" stroke-width="6"/><text x="100" y="118" text-anchor="middle" fill="#fee440" font-family="Fredoka" font-size="76" font-weight="700">?</text></svg>`,
  verbodenWoord: `<svg viewBox="0 0 200 200"><circle cx="100" cy="108" r="68" fill="#181a2f" stroke="#38bdf8" stroke-width="7"/><text x="100" y="119" text-anchor="middle" fill="#38bdf8" font-family="Fredoka" font-size="32" font-weight="700">SHH!</text></svg>`,
  thirtySeconds: `<svg viewBox="0 0 200 200"><circle cx="100" cy="104" r="72" fill="#16182c" stroke="#f97316" stroke-width="7"/><text x="100" y="119" text-anchor="middle" fill="#f97316" font-family="Fredoka" font-size="48" font-weight="700">60s</text></svg>`,
  triviant: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="76" fill="#17192d" stroke="#fff" stroke-width="6"/><text x="100" y="112" text-anchor="middle" font-size="42">👑</text></svg>`,
  pesten: `<svg viewBox="0 0 200 200"><rect x="48" y="28" width="104" height="144" rx="18" fill="#101827" stroke="#00f5d4" stroke-width="5"/><text x="100" y="111" text-anchor="middle" fill="#ff2a85" font-family="Fredoka" font-size="54" font-weight="700">7♠</text></svg>`,
  rumikub: `<svg viewBox="0 0 200 200"><rect x="32" y="42" width="54" height="70" rx="10" fill="#fff" stroke="#f59e0b" stroke-width="4"/><text x="59" y="88" text-anchor="middle" fill="#e11d48" font-family="Fredoka" font-size="32" font-weight="700">8</text><rect x="92" y="42" width="54" height="70" rx="10" fill="#fff" stroke="#f59e0b" stroke-width="4"/><text x="119" y="88" text-anchor="middle" fill="#2563eb" font-family="Fredoka" font-size="32" font-weight="700">9</text><rect x="62" y="120" width="54" height="58" rx="10" fill="#fff" stroke="#f59e0b" stroke-width="4"/><text x="89" y="160" text-anchor="middle" fill="#16a34a" font-family="Fredoka" font-size="28" font-weight="700">10</text></svg>`,
  wieBenIk: `<svg viewBox="0 0 200 200"><rect x="28" y="48" width="144" height="96" rx="24" fill="#00f5d4" stroke="#fff" stroke-width="4"/><text x="100" y="106" text-anchor="middle" fill="#09090f" font-family="Fredoka" font-size="26" font-weight="700">WIE BEN IK?</text></svg>`,
  charades: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="70" fill="#ff2a85" stroke="#fff" stroke-width="4"/><text x="100" y="115" text-anchor="middle" font-size="54">🎭</text></svg>`,
  ganzenbord: `<svg viewBox="0 0 200 200"><rect x="28" y="28" width="144" height="144" rx="26" fill="#121422" stroke="#00e676" stroke-width="5"/><text x="100" y="118" text-anchor="middle" font-size="60">🪿</text></svg>`,
  krokodil: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="76" fill="#30200b" stroke="#f59e0b" stroke-width="6"/><g transform="translate(100 100) scale(.78) translate(-100 -100)"><path d="M52 99 27 77q-9 23 0 46L52 105" fill="#ef6c12" stroke="#ffc04d" stroke-width="4" stroke-linejoin="round"/><path d="M48 101q5-39 49-39 41 0 51 35l-21 6 21 9q-13 34-52 34-44 0-48-45Z" fill="#f5a623" stroke="#ffd166" stroke-width="4"/><path d="M82 65q13-20 27-18l-7 22M86 142q17 19 29 14l-11-20" fill="#f97316" stroke="#ffc04d" stroke-width="4" stroke-linejoin="round"/><path d="M143 91q20 2 22 13-2 12-22 14" fill="#8f0d1a" stroke="#ffd166" stroke-width="3"/><path d="m145 96 8 8-8-1m1 11 8-7-8 1" fill="#fff7e6" stroke="#fff7e6" stroke-width="2"/><circle cx="132" cy="79" r="11" fill="#fff"/><circle cx="136" cy="80" r="5" fill="#171717"/><circle cx="138" cy="78" r="2" fill="#fff"/><path d="M89 81q-11 17-3 35m12-37q-10 18-3 38m12-35q-8 17-1 35" fill="none" stroke="#d97706" stroke-width="3" stroke-linecap="round"/><circle cx="123" cy="96" r="5" fill="#fb7185" opacity=".8"/></g><circle cx="51" cy="64" r="5" fill="#bae6fd" stroke="#e0f2fe" stroke-width="2"/><circle cx="42" cy="48" r="3" fill="#bae6fd" stroke="#e0f2fe" stroke-width="1.5"/><circle cx="58" cy="43" r="2" fill="#bae6fd"/></svg>`,
  vierkant: `<svg viewBox="0 0 200 200"><rect x="40" y="40" width="52" height="52" rx="12" fill="#9d4edd"/><rect x="108" y="40" width="52" height="52" rx="12" fill="#00f5d4"/><rect x="40" y="108" width="52" height="52" rx="12" fill="#ff2a85"/><rect x="108" y="108" width="52" height="52" rx="12" fill="#fee440"/></svg>`,
  mensErgerJeNiet: `<svg viewBox="0 0 200 200"><rect x="28" y="28" width="144" height="144" rx="24" fill="#131629" stroke="#fee440" stroke-width="5"/><circle cx="66" cy="66" r="18" fill="#ef4444"/><circle cx="134" cy="66" r="18" fill="#38bdf8"/><circle cx="66" cy="134" r="18" fill="#22c55e"/><circle cx="134" cy="134" r="18" fill="#facc15"/></svg>`,
  kingsen: `<svg viewBox="0 0 200 200"><rect x="52" y="36" width="96" height="128" rx="14" fill="#fff" stroke="#fb7185" stroke-width="5"/><text x="100" y="114" text-anchor="middle" fill="#e11d48" font-family="Fredoka" font-size="42" font-weight="700">K♥</text></svg>`,
  bussen: `<svg viewBox="0 0 200 200"><rect x="34" y="54" width="132" height="80" rx="20" fill="#38bdf8" stroke="#fff" stroke-width="4"/><circle cx="64" cy="142" r="11" fill="#cbd5e1"/><circle cx="136" cy="142" r="11" fill="#cbd5e1"/><text x="100" y="104" text-anchor="middle" fill="#fff" font-family="Fredoka" font-size="24" font-weight="700">BUS</text></svg>`,
  hogerLager: `<svg viewBox="0 0 200 200"><rect x="56" y="40" width="88" height="118" rx="16" fill="#fff" stroke="#00f5d4" stroke-width="4"/><text x="100" y="112" text-anchor="middle" fill="#09090f" font-family="Fredoka" font-size="42" font-weight="700">7♠</text></svg>`,
  weerwolven: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#18152e" stroke="#9d4edd" stroke-width="5"/><text x="100" y="118" text-anchor="middle" font-size="60">🐺</text></svg>`,
  mexen: `<svg viewBox="0 0 200 200"><rect x="44" y="54" width="112" height="92" rx="18" fill="#181b30" stroke="#fee440" stroke-width="5"/><text x="100" y="112" text-anchor="middle" fill="#fee440" font-family="Fredoka" font-size="30" font-weight="700">MEX 21</text></svg>`,
  kettingreactie: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="72" fill="#181b30" stroke="#00f5d4" stroke-width="6"/><text x="100" y="112" text-anchor="middle" fill="#fff" font-family="Fredoka" font-size="34" font-weight="700">5.0s ⚡</text></svg>`,
  booimit: `<svg viewBox="0 0 200 200"><circle cx="100" cy="106" r="64" fill="#1e2238" stroke="#ff6b35" stroke-width="6"/><text x="100" y="118" text-anchor="middle" fill="#fff" font-family="Fredoka" font-size="28" font-weight="700">BOOM!</text></svg>`,
  airhockey: `<svg viewBox="0 0 200 200"><rect x="46" y="26" width="108" height="148" rx="20" fill="#0f172a" stroke="#00f5d4" stroke-width="5"/><circle cx="100" cy="100" r="14" fill="#fee440"/></svg>`,
  raadjeDraai: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#181b30" stroke="#ff2a85" stroke-width="7"/><text x="100" y="113" text-anchor="middle" fill="#fee440" font-family="Fredoka" font-size="34" font-weight="700">SPIN!</text></svg>`,
  fruitNinja: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#13172a" stroke="#00e676" stroke-width="5"/><text x="100" y="118" text-anchor="middle" font-size="56">🐭</text></svg>`,
  kopOfMunt: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="66" fill="#facc15" stroke="#fde047" stroke-width="5"/><text x="100" y="110" text-anchor="middle" fill="#78350f" font-family="Fredoka" font-size="26" font-weight="700">KOP/MUNT</text></svg>`,
  galgje: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="72" fill="#181b30" stroke="#f97316" stroke-width="5"/><text x="100" y="116" text-anchor="middle" fill="#fff" font-family="Fredoka" font-size="32" font-weight="700">A_C</text></svg>`,
  schaken: `<svg viewBox="0 0 200 200"><rect x="42" y="42" width="116" height="116" rx="20" fill="#1e293b" stroke="#cbd5e1" stroke-width="4.5"/><text x="100" y="124" text-anchor="middle" fill="#fff" font-size="78">♞</text></svg>`,
  kahoot: `<svg viewBox="0 0 200 200"><rect x="36" y="46" width="128" height="108" rx="24" fill="#7c3aed" stroke="#00f5d4" stroke-width="4.5"/><text x="100" y="116" text-anchor="middle" fill="#fff" font-family="Fredoka" font-size="40" font-weight="700">K!</text></svg>`,
  vierOpEenRij: `<svg viewBox="0 0 200 200"><rect x="38" y="44" width="124" height="112" rx="20" fill="#1d4ed8"/><circle cx="72" cy="100" r="16" fill="#fee440"/><circle cx="128" cy="100" r="16" fill="#ff2a85"/></svg>`,
  boterKaasEieren: `<svg viewBox="0 0 200 200"><rect x="38" y="38" width="124" height="124" rx="20" fill="#181b30" stroke="#ff2a85" stroke-width="5"/><text x="100" y="114" text-anchor="middle" fill="#fee440" font-family="Fredoka" font-size="38" font-weight="700">X / O</text></svg>`,
  weetjes300: `<svg viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="87" fill="#252145" stroke="#9583ff" stroke-width="2"/>
    <g fill="none" stroke="#58f5e1" stroke-width="6" stroke-linecap="round">
      <path d="M100 28v8M52 48l7 7M34 94h10M148 48l-7 7M166 94h-10M45 134l9-7M155 134l-9-7"/>
    </g>
    <path d="M80 139c0-21-26-23-26-52a46 46 0 0 1 92 0c0 29-26 31-26 52Z" fill="#ffce47"/>
    <path d="M69 84q3-24 26-29" fill="none" stroke="#fff5aa" stroke-linecap="round" stroke-width="8"/>
    <path d="M95 139V114L82 94l18 7 18-7-13 20v25" fill="none" stroke="#c86d28" stroke-width="5" stroke-linejoin="round"/>
    <path d="M79 142h42v8H79zm3 12h36v7H82zm8 11h20l-5 6H95z" fill="#c2caff"/>
  </svg>`,
  hister: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#181b30" stroke="#fee440" stroke-width="6"/><text x="100" y="116" text-anchor="middle" fill="#fee440" font-family="Fredoka" font-size="30" font-weight="700">🎵 HISTER</text></svg>`,
  lingo: `<svg viewBox="0 0 200 200"><rect x="34" y="54" width="132" height="92" rx="18" fill="#0284c7" stroke="#fff" stroke-width="4"/><text x="100" y="112" text-anchor="middle" fill="#fff" font-family="Fredoka" font-size="34" font-weight="700">LINGO</text></svg>`,
  yahtzee: `<svg viewBox="0 0 200 200"><rect x="44" y="44" width="112" height="112" rx="22" fill="#fff" stroke="#00f5d4" stroke-width="5"/><text x="100" y="118" text-anchor="middle" font-size="54">🎲</text></svg>`,
  memory: `<svg viewBox="0 0 200 200"><rect x="36" y="36" width="128" height="128" rx="22" fill="#1e293b" stroke="#ff2a85" stroke-width="5"/><text x="100" y="116" text-anchor="middle" font-size="54">🃏</text></svg>`,
  impostor: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#18152e" stroke="#ff2a85" stroke-width="5"/><text x="100" y="118" text-anchor="middle" font-size="54">🕵️</text></svg>`,
  deDealer: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#24180a" stroke="#f59e0b" stroke-width="6"/><rect x="46" y="43" width="72" height="104" rx="13" fill="#fff" stroke="#fbbf24" stroke-width="4" transform="rotate(-12 82 95)"/><text x="78" y="96" text-anchor="middle" fill="#e11d48" font-size="34" font-weight="900" transform="rotate(-12 82 95)">A♥</text><rect x="82" y="50" width="72" height="104" rx="13" fill="#111827" stroke="#fff" stroke-width="4" transform="rotate(12 118 102)"/><text x="118" y="112" text-anchor="middle" fill="#fee440" font-size="34" font-weight="900" transform="rotate(12 118 102)">?</text></svg>`,
  presidential: `<svg viewBox="0 0 200 200"><rect x="33" y="38" width="72" height="112" rx="12" fill="#fff" stroke="#38bdf8" stroke-width="5" transform="rotate(-12 69 94)"/><text x="68" y="105" text-anchor="middle" fill="#2563eb" font-size="48" font-weight="900" transform="rotate(-12 68 94)">2</text><rect x="96" y="48" width="72" height="112" rx="12" fill="#fff" stroke="#38bdf8" stroke-width="5" transform="rotate(10 132 104)"/><text x="130" y="114" text-anchor="middle" fill="#e11d48" font-size="42" font-weight="900" transform="rotate(10 132 104)">A</text></svg>`,
  picolo: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#10251d" stroke="#00e676" stroke-width="6"/><path d="M100 45v110M45 100h110M61 61l78 78M139 61l-78 78" stroke="#00e676" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="100" r="28" fill="#182235" stroke="#fff" stroke-width="4"/><text x="100" y="113" text-anchor="middle" fill="#fee440" font-size="38" font-weight="900">F!</text></svg>`,
  stemRonde: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#18152e" stroke="#ff2a85" stroke-width="5"/><text x="100" y="118" text-anchor="middle" font-size="54">🗳️</text></svg>`,
  wieVanDeTwee: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#18152e" stroke="#00f5d4" stroke-width="5"/><text x="100" y="118" text-anchor="middle" font-size="54">⚖️</text></svg>`,
  snelleVinger: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="74" fill="#18152e" stroke="#fee440" stroke-width="5"/><text x="100" y="118" text-anchor="middle" font-size="54">⚡</text></svg>`
};

const GAMES = [
  { id: 'pimpampet', title: 'Letterpijn', badge: 'Klassieker', color: '#00f5d4', sub: 'Draai een letter en noem zo snel mogelijk iets uit de categorie!', rules: '1. Draai het letterwiel.\n2. Wie het eerst een geldig woord met die letter roept wint!' },
  { id: 'truthOrDare', title: 'Truth or Dare', badge: 'Party', color: '#ff2a85', sub: 'Kies jij voor de keiharde waarheid of een legendarische opdracht?', rules: '1. Kies Truth of Dare.\n2. Voer de opdracht uit of beantwoord eerlijk.' },
  { id: 'vraagMaarRaak', title: 'Vraag Maar Raak!', badge: 'Vraagthema’s', color: '#fee440', sub: 'Kies één thema of maak je eigen mix.', rules: '1. Kies minimaal 1 categorie.\n2. Trek om de beurt een kaart.' },
  { id: 'verbodenWoord', title: 'Verboden Woord', badge: 'Tikkende Wekker', color: '#38bdf8', sub: 'Normaal (1 woord) of Extreem (4 verboden woorden) met wekker!', rules: '1. Omschrijf het woord zonder de verboden woorden te gebruiken.' },
  { id: 'thirtySeconds', title: 'Woordensprint', badge: 'Tegen de klok', color: '#f97316', sub: 'Omschrijf 5 begrippen binnen 60 seconden!', rules: '1. Omschrijf de 5 woorden zonder het woord zelf te noemen.' },
  { id: 'triviant', title: 'Hersenspinsels', badge: 'Bordspel', color: '#38bdf8', sub: 'Verzamel alle 6 de taartpunten op het speelbord!', rules: '1. Gooi de dobbelsteen en beantwoord de vraag goed.' },
  { id: 'wieBenIk', title: 'Wie Ben Ik?', badge: 'Voorhoofd', color: '#00f5d4', sub: 'Houd de telefoon tegen je voorhoofd en raad wie je bent!', rules: '1. Stel ja/nee-vragen om te raden wie je bent.' },
  { id: 'charades', title: 'Wie Doe Ik Na?', badge: 'Uitbeelden', color: '#ff2a85', sub: 'Beeld het uit zonder geluid te maken!', rules: '1. Geen geluiden maken; wie het eerst raadt wint!' },
  { id: 'ganzenbord', title: 'Bord van Issues', badge: '40 Vakjes Slang', color: '#00e676', sub: 'Tik op het bord om te dobbelen tot de FINISH!', rules: '1. Tik op het speelbord om te dobbelen.\n2. Je mag elke vraagkaart één keer wisselen met Andere vraag. Dit geldt ook voor spicy vragen.\n3. Bij Speler links of Speler rechts telt wie er aan tafel naast de speler aan de beurt zit.' },
  { id: 'krokodil', title: 'Blub Bijt', badge: 'Realistisch 3D', color: '#f59e0b', sub: 'Druk om de beurt een tand in zonder dat hij HAP doet!', rules: '1. Tik op een tand; 1 kies is rot!' },
  { id: 'vierkant', title: 'Vierkant', badge: 'Hoger of lager', color: '#9d4edd', sub: 'Hoe lang durf je door te spelen voordat je de beurt doorgeeft?', rules: '1. Tik op een roze kaart. Kies eventueel een andere open buurkaart om mee te vergelijken.\n2. Raad hoger of lager. Gelijk telt als fout. Na een goed antwoord kun je doorgaan of de beurt doorgeven.\n3. Bij een fout gaan de kaarten van deze beurt weer dicht zodra je de beurt doorgeeft. De inzet stijgt met elke juiste gok.\n4. Het spel eindigt zodra alle kaarten open liggen.' },
  { id: 'mensErgerJeNiet', title: 'Pionnenpijn', badge: 'Klassieker Bord', color: '#ef4444', sub: 'Tik op het bord om te dobbelen en breng je 4 pionnen thuis!', rules: '1. Gooi 6 om te starten en sla elkaars pionnen eraf.' },
  { id: 'kingsen', title: 'Kingsen', badge: "King's Cup", color: '#fb7185', sub: 'Trek een kaart en verzin samen gekke regels.', rules: 'Trek om de beurt een kaart. Bij de vierde koning doet iedereen mee aan een groepsproost. Je mag altijd passen.' },
  { id: 'bussen', title: 'Slokkenrit', badge: 'Ride the Bus', color: '#38bdf8', sub: 'Verzamel vier kaarten en speel ze weg op de piramide!', rules: '1. Raad om de beurt de kleur, hoger of lager, binnen of buiten en het symbool. Elke speler verzamelt vier kaarten.\n2. Tik in de piramide op een kaart van de onderste dichte rij. Speel de rij uit voordat je naar boven gaat.\n3. Sleep een handkaart met dezelfde waarde op het bord. Kies daarna aan wie je uitdeelt. Tikken op de handkaart werkt ook. Per rij deel je één tot vier slokken uit.\n4. Na de laatste kaart moet de speler met de meeste kaarten in de bus. Raad zeven kaarten achter elkaar goed.' },
  { id: 'pesten', title: 'Pesten', badge: 'Kaartspel', color: '#00f5d4', sub: 'Speel je kaarten slim weg en pest met speciale kaarten!', rules: '1. Iedereen krijgt 7 kaarten. Leg dezelfde soort of waarde, of speel een boer. Tik op een kaart en bevestig, of sleep hem omhoog.\n2. Een 2 of 7 betekent twee pakken. Leg er een 2 of 7 op om de straf door te geven en met twee te verhogen.\n3. Een 8 slaat de volgende speler over. Een aas keert de richting om. Met een boer kies je de soort.\n4. Pak je een kaart of de straf, dan eindigt je beurt. De eerste met een lege hand wint, ook met een actiekaart.' },
  { id: 'rumikub', title: 'Tafelruzie', badge: 'Tegels & Tactiek', color: '#f59e0b', sub: 'Leg slimme setjes en reeksen en raak als eerste je tegels kwijt!', rules: '1. Maak geldige groepjes of reeksen van minimaal 3 tegels.' },
  { id: 'hogerLager', title: 'Hoger / Lager', badge: 'Snel Kaartspel', color: '#00f5d4', sub: 'Raad of de volgende kaart hoger of lager is!', rules: '1. Goed = +1 in de pot; fout = drinken!' },
  { id: 'weerwolven', title: 'Nachtprooi', badge: 'Spelleider', color: '#9d4edd', sub: 'De app is de spelleider tijdens de nacht en dag!', rules: '1. Bekijk in stilte je rol en stem overdag de weerwolf weg.' },
  { id: 'mexen', title: 'Mexen', badge: 'Dobbelspel', color: '#fee440', sub: 'Gooi 2 dobbelstenen in max. 3 worpen; 21 = MEX!', rules: '1. Hoogste steen is tiental; wie het laagst gooit verliest.' },
  { id: 'kettingreactie', title: 'Kettingreactie Woorden', badge: '5s Ketting', color: '#00f5d4', sub: '5 seconden per beurt om een woord te noemen!', rules: '1. Zeg een woord en tik op de kaart om te resetten.' },
  { id: 'airhockey', title: 'Airhockey', badge: '1 vs 1 Tafel', color: '#38bdf8', sub: 'Speel 1 tegen 1 of tegen AI op één scherm!', rules: '1. Eerste bij 7 goals wint!' },
  { id: 'raadjeDraai', title: 'Raadje Draai', badge: 'Opdrachtrad', color: '#ff2a85', sub: 'Draai aan het rad en voer de opdracht uit!', rules: '1. Tik op het rad om te draaien.' },
  { id: 'fruitNinja', title: 'Rommelgevecht', badge: 'Arcade', color: '#00e676', sub: 'Swipe de items en ontwijk de 3 muizen!', rules: '1. Swipe in 30s zoveel mogelijk punten bij elkaar.' },
  { id: 'kopOfMunt', title: 'Kop of Munt', badge: '3D Muntworp', color: '#fee440', sub: 'Kies Kop of Munt en gooi de 3D-munt op!', rules: '1. Kies Kop of Munt en tik op de munt.' },
  { id: 'galgje', title: 'Galgje', badge: 'Woordspel', color: '#f97316', sub: 'Raad het woord binnen 6 fouten!', rules: '1. Tik op letters om het woord te raden.' },
  { id: 'schaken', title: 'Schaakspel', badge: '1 vs 1 Bord', color: '#cbd5e1', sub: 'Speel schaak tegen AI of 1 tegen 1!', rules: '1. Wit begint; sla de koning van de tegenstander.' },
  { id: 'kahoot', title: 'Quiz', badge: 'Alleen QR-code', color: '#9d4edd', sub: 'Kies uit 136 thema’s en stem samen op elke vraag!', rules: '1. Kies thema’s en maak een QR-kamer. 2. Iedereen kiest een antwoord op het eigen scherm. 3. De host onthult het antwoord. Na drie vragen verschijnt de tussenstand.' },
  { id: 'vierOpEenRij', title: '4 op een Rij', badge: '1 of 2 Spelers', color: '#38bdf8', sub: 'Maak als eerste 4 op een rij!', rules: '1. Laat schijven vallen en maak 4 op een rij.' },
  { id: 'boterKaasEieren', title: 'Boter, Kaas & Eieren', badge: '1 of 2 Spelers', color: '#ff2a85', sub: 'Zet als eerste 3 op een rij!', rules: '1. Klassiek 3x3 duel.' },
  { id: 'weetjes300', title: 'Weetjes', badge: '2 speelwijzen', color: '#a99aff', sub: 'Lees een willekeurig weetje of raad of een uitspraak klopt.', rules: 'Kies een speelwijze om direct te beginnen. Bij Willekeurig weetje lees je om de beurt een feit voor. Bij Raad het weetje kies je Waar of Niet waar. Na het antwoord zie je of je het goed had. Tik op Volgend weetje om de beurt door te geven.' },
  { id: 'lingo', title: 'Woordenjacht', badge: 'Woordraadspel', color: '#00e676', sub: 'Raad het 5-letterwoord!', rules: '1. Blauw = juiste plek, geel = andere plek.' },
  { id: 'yahtzee', title: 'Dobbelkoorts', badge: '5 Dobbelstenen', color: '#00f5d4', sub: 'Gooi met 5 dobbelstenen en scoor combinaties!', rules: '1. Max. 3 worpen per beurt.' },
  { id: 'memory', title: 'Zoek de paren', badge: 'Geheugenspel', color: '#ff2a85', sub: 'Vind alle gelijke paren!', rules: '1. Draai steeds 2 kaarten om.' },
  { id: 'impostor', title: 'Impostor', badge: 'Social Deduction', color: '#9d4edd', sub: 'Ontmasker wie het geheime woord niet kent!', rules: '1. Geef om de beurt een hint en stem de Impostor weg.' },
  { id: 'deDealer', title: 'De Dealer', badge: 'Hoger of Lager', color: '#f59e0b', sub: 'Raad de kaart: raak of drink — en houd je eigen kaart geheim.', rules: 'De dealer trekt een kaart. Raad de waarde; na een hogere/lagerhint krijg je nog één kans. Bij drie mislukte beurten wisselt de dealer.' },
  { id: 'presidential', title: 'Presidential', badge: 'Klootzakken', color: '#38bdf8', sub: 'Speel hogere kaartsets, raak als eerste je hand kwijt en stijg in rang.', rules: 'Begin met de laagste klaveren. Speel een hogere set met evenveel kaarten of pas. Een 2 of vier dezelfde kaarten brandt de stapel. De eerste is President; de laatste Klootzak.' },
  { id: 'picolo', title: 'Feeststapel', badge: 'Party-kaarten', color: '#00e676', sub: 'Opdrachten, stemrondes, mini-games en regels voor de hele groep.', rules: 'Trek om de beurt een kaart, voer de opdracht uit, stem, of voeg een tijdelijke groepsregel toe.' },
  { id: 'kartRace', title: 'No Drink and Drive', badge: 'Solo of QR', color: '#ff2a85', sub: 'Kies je kart en stuur. Race twee rondes en leeg je virtuele glas tijdens een stop!', rules: '1. Oefen tegen drie computerrijders of race via QR. Kies je kart, figuurtje en besturing. De spelleider kiest de baan. Gasten tikken op Ik ben klaar.\n2. Sleep aan het stuur of gebruik de pijltjes. Zet Pedalen aan om zelf gas te geven. Anders rijdt je kart automatisch. Op het toetsenbord stuur je met ← en →, rem je met ↓ en geef je gas met ↑.\n3. Tik op Stoppen of druk op G. Pas bij 0 km/u kun je Drinken of G ingedrukt houden. Het glas water bestaat alleen in het spel. Je kunt tussendoor met Gas verder rijden.\n4. Het glas moet leeg zijn vóór de finish. Anders remt je kart vanzelf en moet je de drinkstop afmaken. Wie na twee rondes als eerste over de streep komt, wint.\n5. Houd Drift (Shift) vast in de bocht en laat los bij gele vonken. Turbo (spatie) en gele pijlen geven extra snelheid. Roze pijlen laten je springen.' },
];

const RAADJE_CATEGORIES = [{"id":"partyMix","name":"Party Mix","emoji":"🎉","slots":["Neem 2 slokken","Deel 3 slokken uit","Doe 10 push-ups","Spreek met accent","Laat laatste foto zien","Iedereen drinkt!","Wissel met buur","Vrije keuze!"]},{"id":"drankOpdrachten","name":"Drank Opdrachten","emoji":"🍻","slots":["1 slok","2 slokken","3 slokken","Deel 2 uit","Deel 4 uit","Pauze!","Doe de wave!","Safe / Vrij!"]},{"id":"spicyUitdaging","name":"Spicy Uitdaging","emoji":"🌶️","slots":["Laat laatste DM zien","Zoekgeschiedenis check","Eerlijke bekentenis","Stuur emoji naar crush","30s oogcontact","Kies iemand voor 3 slokken","Truth of 3 slokken","Spicy dilemma!"]},{"id":"gekkeActies","name":"Gekke Acties","emoji":"🤪","slots":["Catwalk loopje","Zing een refrein","Dier nadoen","Dans 15 seconden","Praat als nieuwslezer","10 squats","Gekke pose","Compliment voor groep"]},{"id":"vragenRonde","name":"Vragenronde","emoji":"❓","slots":["Grootste blunder?","Guilty pleasure?","Beste date ooit?","Bucketlist top 1?","Slechte gewoonte?","Wie vertrouw je blind?","Gekste droom?","Vrije vraag!"]},{"id":"vriendenRoast","name":"Vrienden Roast","emoji":"🎯","slots":["Wie is het meest dramatisch?","Slechtste smaak in dates?","Meest vergeetachtig?","Eerste in horrorfilm?","Meeste geld aan onzin?","Langzaamste eter?","Grootste opschepper?","Roast iemand!"]},{"id":"tegenDeKlok","name":"Tegen de Klok","emoji":"⏱️","slots":["Noem 5 merken in 10s","3 landen in 5s","Rijmwoord in 5s","Alphabet challenge","Tongbreker 3x snel","Noem 4 kleuren","Tel terug vanaf 15","Snelle reactie!"]},{"id":"helemaalZelf","name":"Helemaal Zelf","emoji":"✏️","slots":["Vak 1","Vak 2","Vak 3","Vak 4","Vak 5","Vak 6","Vak 7","Vak 8"]}];

const VMR_CATEGORIES = [
  { id: 'grappigeVragen', name: 'Grappige Vragen', emoji: '😂', color: '#fde047' },
  { id: 'normaleVragen', name: 'Normale Vragen', emoji: '💬', color: '#38bdf8' },
  { id: 'spicy', name: 'Spicy', emoji: '🌶️', color: '#ff2a85' },
  { id: 'extreem', name: 'Extreem', emoji: '🔥', color: '#ff6b35' },
  { id: 'dilemmas', name: "Dilemma's", emoji: '⚖️', color: '#00f5d4' },
  { id: 'nooitHebIkOoit', name: 'Nooit Heb Ik Ooit', emoji: '🙈', color: '#fee440' },
  { id: 'opbiechten', name: 'Opbiechten', emoji: '🤫', color: '#c084fc' },
  { id: 'vriendenRoast', name: 'Vrienden Roast', emoji: '🎯', color: '#fb7185' },
  { id: 'gekkeOpdrachten', name: 'Gekke Opdrachten', emoji: '🤪', color: '#00e676' },
  { id: 'diepeVragen', name: 'Diepe Vragen', emoji: '💭', color: '#00bbf9' }
];
