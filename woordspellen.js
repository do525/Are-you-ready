// Pimpampet, Verboden Woord, 30 Seconds, Galgje & Kettingreactie
DATA_POOLS.pimpampetCats = [
  "Land of Stad", "Beroep", "Dier", "Eten of Drinken", "Beroemdheid",
  "Merknaam", "Sport of Hobby", "Film of Serie", "Een app op je telefoon", "Een snack uit de frituur"
];

DATA_POOLS.verbodenNormaal = [
  { word: "Kapsalon", forbidden: ["Kapsalon"] },
  { word: "Stroopwafel", forbidden: ["Stroopwafel"] },
  { word: "Bitterbal", forbidden: ["Bitterbal"] },
  { word: "Sinterklaas", forbidden: ["Sinterklaas"] }
];

DATA_POOLS.verbodenExtreem = [
  { word: "Max Verstappen", forbidden: ["Formule 1", "Red Bull", "Racen", "Zandvoort"] },
  { word: "Harry Potter", forbidden: ["Tovenaar", "Zweinstein", "Bril", "Toverstaf"] },
  { word: "Kapsalon", forbidden: ["Shoarma", "Friet", "Kaas", "Knoflooksaus"] }
];

DATA_POOLS.thirtySeconds = [
  ["Amsterdam", "Sinterklaas", "Fiets", "Voetbal", "Pannenkoek"],
  ["Eiffeltoren", "Pizza", "Zon", "Gitaar", "Trein"],
  ["Beyoncé", "IJsbeer", "Kaas", "Bioscoop", "Koffer"]
];

DATA_POOLS.galgje = [
  "BIERFLES", "FEESTJE", "VRIENDEN", "DRINKEN", "SPELLETJE",
  "BORREL", "PROOST", "KAPSALON", "KAMPIOEN"
];

DATA_POOLS.kettingPrompts = [
  { kind: 'STARTLETTER', value: 'A' }, { kind: 'STARTLETTER', value: 'B' },
  { kind: 'STARTLETTER', value: 'K' }, { kind: 'STARTLETTER', value: 'S' },
  { kind: 'THEMA', value: 'Dieren' }, { kind: 'THEMA', value: 'Eten & Snacks' },
  { kind: 'THEMA', value: 'Landen & Steden' }, { kind: 'THEMA', value: 'Drankjes' }
];
