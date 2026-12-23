/* Het spelfilter werkt ook zonder netwerk. Favorieten blijven op dit apparaat. */
(() => {
  const games = [
    ['wieZou','Wie zou het meest…','👀','#ffd477','Stemmen','Kies wie van jullie het best bij de vraag past.','Iedereen stemt in het geheim op één naam. De meeste stemmen winnen de ronde. Bij gelijkspel zijn er meerdere winnaars.'],
    ['tweeWaarheden','Twee waarheden, één leugen','🤥','#ff9274','Bluffen','Schrijf drie verhalen over jezelf. Wie prikt door de leugen heen?','Vul drie verschillende uitspraken in en markeer de leugen. De anderen raden om de beurt. Wie juist gokt scoort. Als niemand juist gokt wint de verteller.'],
    ['tijdbom','De Tikkende Bom','💣','#ff678e','Tegen de klok','Geef snel antwoord en speel de bom door. Wanneer gaat hij af?','Start de geheime timer. Noem iets uit de categorie en geef de bom door. Herhalen mag niet. Wie de bom vasthoudt als hij afgaat verliest.'],
    ['geheimeMissie','Geheime missie','🕵️','#c39aff','Geheim','Voer ongemerkt je eigen missie uit tijdens de avond.','Lees om de beurt je geheime missie. Probeer die uit te voeren terwijl jullie andere spellen spelen. Open dit spel opnieuw om de missies samen na te kijken.'],
    ['rangschik','Rangschik de groep','🏅','#ffb663','Groepsstem','Wie staat er bovenaan? Maak je eigen ranglijst van de groep.','Iedereen zet de spelers van meest naar minst passend. De app telt de posities bij elkaar op. De beste gemiddelde plek wint.'],
    ['tekenen','Tekenen & Raden','🎨','#43e8da','Tekenfeest','Teken het geheime woord en laat je vrienden raden.','De tekenaar ziet een woord. Maak een tekening zonder letters en stuur deze door. Alle anderen raden om de beurt. Wie goed raadt scoort, net als de tekenaar als iemand het woord raadt.'],
    ['tekenketting','Tekenketting','🖌️','#f8a6e2','Samen spelen','Van woord naar tekening en weer terug. Wat blijft er over?','Teken het geheime woord. De volgende speler beschrijft je tekening en de speler daarna tekent die beschrijving. Bekijk samen de hele ketting aan het eind.'],
    ['wieSchreef','Wie schreef dit?','💌','#ff799e','Anonieme antwoorden','Schrijf je antwoord op. Herkennen jullie elkaar terug?','Iedereen beantwoordt dezelfde vraag. De antwoorden komen in willekeurige volgorde langs. Raad om de beurt de auteur. Je krijgt geen punt voor je eigen antwoord.'],
    ['minigolf','Minigolf','⛳','#65efaf','5 holes','Mik langs de obstakels en win in zo min mogelijk slagen.','Sleep vanaf de bal naar achteren en laat los. Je kunt ook de richting en kracht instellen. Speel per persoon een hole uit met maximaal acht slagen. Na vijf holes wint de laagste totaalscore.'],
    ['zeeslag','Zeeslag','🚢','#64caff','1 tegen 1','Verstop je vloot en speur de schepen van je tegenstander op.','Plaats vier schepen van 4, 3, 3 en 2 vakken. Schiet op een vak van het andere bord. Bij een treffer schiet je opnieuw. Laat als eerste de hele vloot zinken.'],
    ['dammen','Dammen','⚪','#ffd777','1 tegen 1','Verover het bord tegen een vriend of de computer.','Wit begint. Zet schuin vooruit, sla ook achteruit. De langste slag is verplicht. Aan de overkant krijg je een dam die verder kan schuiven en slaan. Blokkeer de ander of sla alle stenen.'],
    ['domino','Domino','🁢','#8bc2ff','2–4 spelers','Leg je stenen aan de passende kant van de rij.','Leg één steen links of rechts aan. Kun je niet, pak dan een steen tot je kunt spelen of de pot leeg is. De eerste lege hand wint. Bij vastlopen wint de laagste som van ogen.'],
    ['kwartet','Kwartet','🦜','#ffb757','2–6 spelers','Vraag slim naar kaarten en maak de meeste kwartetten.','1. Tik op een kaart in je hand om een groep te kiezen. Kies een tegenstander en tik op de kaart die je wilt vragen.\n2. Hebbes? Dan mag je nog een keer. Anders is die speler aan de beurt. Vier kaarten van dezelfde groep vormen een kwartet. Wie de meeste kwartetten verzamelt, wint.\n3. Met twee spelers krijg je elk tien kaarten. Bij een misser pak je een kaart uit de pot zolang dat kan. Een lege hand wordt uit de pot aangevuld.'],
    ['emojiQuiz','Emoji Quiz','🧩','#83d5ff','Raad het plaatje','Welke uitdrukking, film of welk woord zie je in de emoji’s?','Kies om de beurt één van de vier antwoorden. Elk juist antwoord telt mee. Iedereen krijgt drie vragen, daarna verschijnt de eindstand.']
  ];
  const stakeRules='Iedereen kiest een inzet van 1 tot 5. Speel je om punten, dan win of verlies je je inzet. Je score kan onder nul komen. Bij slokken mag de winnaar de inzet uitdelen en blijft de score gelijk. Bij gelijkspel gebeurt er niets.';
  for(const [id,g] of Object.entries(GOKSPELLEN)){
    games.push([id,g.title,g.icon,g.color,g.sub,g.rule,g.rule+'\n\n'+stakeRules]);
  }
  for (const [id,title,icon,color,badge,sub,rules] of games) {
    GAMES.push({id,title,icon,color,badge,sub,rules,fresh:!GOKSPELLEN[id]||id==='plinko'});
    GAME_ART[id]='<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="67" fill="'+color+'" opacity=".14"/><circle cx="80" cy="80" r="63" stroke="'+color+'" stroke-width="2" fill="none" stroke-dasharray="75 13 14 9"/><text x="80" y="108" text-anchor="middle" font-family="Segoe UI Emoji,Apple Color Emoji,sans-serif" font-size="82">'+icon+'</text></svg>';
  }
  GAME_ART.domino='<svg viewBox="0 0 160 160" aria-hidden="true"><circle fill="#8bc2ff33" cx="80" cy="80" r="67"/><g transform="rotate(24 80 80)"><rect x="52" y="29" width="56" height="108" rx="8" fill="#728eb1"/><rect x="52" y="25" width="56" height="106" rx="8" fill="#fff"/><path stroke="#788397" stroke-width="2" d="M56 78h48"/><g fill="#101629">'+[[66,38],[80,52],[94,66],[66,91],[94,91],[80,104],[66,118],[94,118]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5"/>`).join('')+'</g></g></svg>';
  GAME_ART.plinko='<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="68" fill="#58429155"/><circle cx="80" cy="27" r="10" fill="#eea5ff"/>'+
    Array.from({length:5},(_,i)=>Array.from({length:i+1},(_,j)=>'<circle cx="'+(80-12*i+24*j)+'" cy="'+(47+i*16)+'" r="4" fill="white"/>').join('')).join('')+
    '<path d="M37 127h21" stroke="#ffe15a" stroke-width="12"/><path d="M69 127h21" stroke="#64caff" stroke-width="12"/><path d="M101 127h21" stroke="#b186ff" stroke-width="12"/></svg>';
  GAME_ART.roulette=`<svg viewBox="0 0 160 160" aria-hidden="true">
    <circle cx="80" cy="84" r="65" fill="#8d462e"/>
    <circle cx="80" cy="80" r="63" fill="#172030" stroke="#ffca78" stroke-width="6"/>
    <circle cx="80" cy="80" r="49" fill="#07605a" stroke="#fe4162" stroke-width="21" stroke-dasharray="15.394 15.394"/>
    <path d="M71 21Q80 19 89 21L86 42H74Z" fill="#2ed889"/>
    <circle cx="80" cy="80" r="39" fill="none" stroke="#ffe2a6" stroke-width="3"/>
    <path d="m64 64 32 32m-32 0 32-32" stroke="#ffbd60" stroke-width="9" stroke-linecap="round"/>
    <circle cx="80" cy="80" r="11" fill="#ffe698"/><circle cx="106" cy="36" r="7" fill="white"/>
  </svg>`;
  GAME_ART.eenentwintig=`<svg viewBox="0 0 160 160" aria-hidden="true">
    <g transform="rotate(-16 57 77)"><rect x="20" y="23" width="72" height="106" rx="10" fill="#f3efff"/>
    <path d="M33 53l9-21 9 21m-15-6h13" stroke="#24243d" stroke-linejoin="round" fill="none" stroke-width="5"/>
    <path d="M52 59C26 81 30 96 49 90L44 100H60L55 90C73 96 79 81 52 59" fill="#20243e"/></g>
    <g transform="rotate(13 99 86)"><rect x="61" y="31" width="75" height="108" rx="10" fill="white" stroke="#ada7e3" stroke-width="4"/>
    <path d="M68 45l5-4v19M81 42h10v16H81z" stroke="#f92d5b" stroke-width="4" fill="none"/>
    <path d="M98 109C72 89 72 69 88 69Q96 69 98 77Q102 69 109 69C125 69 125 89 98 109" fill="#f92d5b"/></g>
  </svg>`;
  GAME_ART.balletjeBalletje=`<svg viewBox="0 0 160 160" aria-hidden="true">
    <ellipse cx="80" cy="118" rx="74" ry="10" fill="#0c081c" opacity=".35"/>
    <circle cx="80" cy="102" r="16" fill="#ffb632"/><circle cx="75" cy="96" r="6" fill="#ffeb91"/>
    ${[8,58,108].map((x,i)=>`<g transform="translate(${x} ${i===1?22:64})">
      <path d="M6 4Q22-2 38 4L43 52Q22 60 1 52Z" fill="${i===1?'#ff8fd1':'#d861ac'}"/>
      <path d="M10 8L7 46" stroke="#ffc7ec" stroke-width="5" stroke-linecap="round"/>
      <path d="M2 50Q22 56 42 50" fill="none" stroke="#873679" stroke-width="6" stroke-linecap="round"/>
    </g>`).join('')}
  </svg>`;
  GAME_ART.lotto=`<svg viewBox="0 0 160 160" aria-hidden="true">
    ${[[47,65,'#fe688b',3],[110,56,'#5de5bd',8],[86,107,'#ffc056',7]].map(([x,y,color,n])=>`<g transform="translate(${x} ${y})">
      <circle r="36" fill="${color}"/><circle cy="3" r="21" fill="white"/>
      <text y="15" font-size="33" font-family="Arial,sans-serif" font-weight="900" text-anchor="middle" fill="#1b2136">${n}</text>
      <path d="M-23-15Q-19-23-8-26" fill="none" stroke="white" opacity=".65" stroke-width="5" stroke-linecap="round"/>
    </g>`).join('')}
  </svg>`;
  const featured=['tekenen','minigolf','tijdbom','zeeslag','wieZou','tekenketting','tweeWaarheden','plinko','kwartet','emojiQuiz','geheimeMissie','rangschik','wieSchreef','domino','dammen'];
  const catalog=[...featured.map(id=>GAMES.find(g=>g.id===id)),...GAMES.filter(g=>!g.fresh)];
  const aliases={thirtySeconds:'30 seconds',memory:'memory',picolo:'picolo'};
  const luckIds=[...Object.keys(GOKSPELLEN),'kopOfMunt','mexen','hogerLager'];
  const tags=[
    ['all','Alle spellen'],['fav','Favorieten'],['new','Nieuw'],
    ['party','Party','truthOrDare vraagMaarRaak verbodenWoord thirtySeconds wieBenIk charades krokodil weerwolven raadjeDraai impostor picolo wieZou tweeWaarheden tijdbom geheimeMissie rangschik tekenen tekenketting wieSchreef'],
    ['cards','Kaartspellen','vierkant kingsen bussen pesten hogerLager deDealer presidential kwartet'],
    ['board','Bordspellen','triviant ganzenbord mensErgerJeNiet rumikub schaken vierOpEenRij boterKaasEieren memory dammen zeeslag domino yahtzee mexen'],
    ['luck','Gokspellen',luckIds.join(' ')],
    ['arcade','Arcade','kartRace airhockey fruitNinja minigolf krokodil tijdbom'],
    ['quiz','Quiz & kennis','pimpampet triviant kahoot weetjes300 lingo galgje emojiQuiz kettingreactie'],
    ['qr','QR-multiplayer','tekenen tekenketting wieSchreef wieZou tweeWaarheden rangschik geheimeMissie kahoot kartRace impostor presidential deDealer pesten kwartet domino zeeslag dammen minigolf emojiQuiz tijdbom'],
    ['duel','1 tegen 1','airhockey vierOpEenRij boterKaasEieren schaken dammen zeeslag minigolf memory domino']
  ];
  const key='ayr.favorieten.v1';
  const favorites=new Set();
  try { for(const id of JSON.parse(localStorage.getItem(key)||'[]')) favorites.add(id); } catch {}
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  let active=null;
  const $=id=>document.getElementById(id);
  const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-2 5 7-1 12 6 17-1 26 5 21 12Z"/></svg>';
  // Illustraties in dezelfde kleuren als de spelkaarten.
  const categories={
    party:['#ff65a8',`
      <path d="M12 73 28 24l34 33-46 20q-6 2-4-4" fill="#ffb63d"/>
      <path d="M13 69 55 47l7 10-46 20q-6 2-3-8" fill="#ff7839"/>
      <path d="m22 42 13-9 10 9-27 14ZM14 66l37-21 8 8-47 20Z" fill="#ff4c89"/>
      <ellipse cx="45" cy="41" rx="25" ry="10" transform="rotate(44 45 41)" fill="#9d2c75" stroke="#ff95b4" stroke-width="3"/>
      <path d="M44 38c2-12 17-11 12-22s-19 4-6 6 19-1 18-14" fill="none" stroke="#5bf2db" stroke-width="4" stroke-linecap="round"/>
      <path d="M54 45q13-15 29-8M36 34q3-13-5-21" fill="none" stroke="#ffd862" stroke-width="4" stroke-linecap="round"/>
      <path d="M67 52l6-3 5 7-6 3zM14 20l5-3 4 7-5 3z" fill="#a590ff"/>
      <path d="m78 12 3 6 7 3-7 3-3 7-3-7-6-3 6-3Z" fill="#ff86bd"/>
      <circle cx="11" cy="39" r="3" fill="#72ecff"/><circle cx="85" cy="46" r="2.7" fill="#ffe783"/>`],
    cards:['#39e0ce',`
      <g transform="rotate(-20 35 42)"><rect x="14" y="12" width="43" height="59" rx="7" fill="#29619e"/><rect x="14" y="9" width="43" height="59" rx="7" fill="#60dad6"/>
      <rect x="18" y="13" width="35" height="51" rx="4" fill="#26668b" stroke="#ccfcfc" stroke-width="2"/><path d="m35 21 11 17-11 18-11-18z" fill="#66e4ee"/></g>
      <g transform="rotate(13 59 42)"><rect x="35" y="12" width="46" height="62" rx="7" fill="#88a8cd"/><rect x="35" y="9" width="46" height="62" rx="7" fill="#fffdf7"/>
      <path d="M58 54 46 42c-8-10 5-18 12-10 7-8 20 0 12 10Z" fill="#ff4267"/>
      <path d="M41 23l3-8 3 8m-5-2h4M69 57l3 8 3-8m-5 2h4" fill="none" stroke="#e52551" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`],
    board:['#ae8bff',`
      <path d="M5 51 48 32l43 19v8L48 79 5 59Z" fill="#8664d9"/><path d="m48 71 43-20v8L48 79Z" fill="#593fa0"/>
      <g transform="matrix(1 .46 -1 .46 48 31)"><path d="M0 0h43v43H0z" fill="#efefff"/><path d="M0 0h14v14H0z M29 0h14v14H29z M14 14h15v15H14z M0 29h14v14H0z M29 29h14v14H29z" fill="#af98fc"/></g>
      <g fill="#ff6181"><ellipse cx="33" cy="51" rx="14" ry="6" fill="#953361"/><path d="M28 34h10c0 11 9 10 9 16s-28 6-28 0 9-6 9-16"/><circle cx="33" cy="28" r="11"/></g>
      <circle cx="29" cy="24" r="3" fill="#ffbecc"/>
      <g fill="#45dec6"><ellipse cx="63" cy="43" rx="14" ry="6" fill="#147c8e"/><path d="M58 25h10c0 11 9 10 9 16s-28 6-28 0 9-6 9-16"/><circle cx="63" cy="19" r="11"/></g>
      <circle cx="59" cy="15" r="3" fill="#d2fff3"/>`],
    luck:['#ffb251',`
      <g fill="#ea8732" stroke="#995126" stroke-width="1.5"><rect x="50" y="54" width="39" height="15" rx="7"/><rect x="50" y="47" width="39" height="15" rx="7"/><rect x="50" y="40" width="39" height="15" rx="7"/></g>
      <ellipse cx="69.5" cy="41" rx="19" ry="7" fill="#ffcb40" stroke="#ffeb85" stroke-width="3"/>
      <g transform="rotate(-15 36 39)"><path d="M8 25 31 10l32 10v35L40 71 8 59Z" fill="#ef315b" stroke="#f05268" stroke-linejoin="round" stroke-width="4"/>
      <path d="M40 36 63 20v35L40 71Z" fill="#af2354"/><path d="M8 25 31 10l32 10-23 16Z" fill="#ff8590"/>
      <g fill="#fff8e9"><ellipse cx="35" cy="23" rx="5" ry="3"/><ellipse cx="18" cy="37" rx="3.5" ry="4"/><ellipse cx="24" cy="47" rx="3.5" ry="4"/><ellipse cx="30" cy="57" rx="3.5" ry="4"/>
      <ellipse cx="48" cy="41" rx="2.8" ry="4"/><ellipse cx="56" cy="36" rx="2.8" ry="4"/><ellipse cx="48" cy="56" rx="2.8" ry="4"/><ellipse cx="56" cy="51" rx="2.8" ry="4"/></g></g>
      <path d="m76 6 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffdb6c"/>`],
    arcade:['#6d9cff',`
      <path d="M46 30c2-14 16-6 14-17-2-9-24 2-25-8" fill="none" stroke="#7989f6" stroke-width="5" stroke-linecap="round"/>
      <path d="M30 25h36q12 0 17 13l7 24c3 15-10 20-20 11L59 62H37L26 73C16 82 3 77 6 62l7-24q5-13 17-13" fill="#5147bc"/>
      <path d="M30 21h36q12 0 17 13l7 24c3 13-10 18-20 9L59 56H37L26 67C16 76 3 71 6 58l7-24q5-13 17-13" fill="#879ffc"/>
      <path d="M15 35q4-11 15-11h36q9 0 13 7" fill="none" stroke="#d4e4ff" stroke-width="3" stroke-linecap="round"/>
      <path d="M25 30h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#22234f"/>
      <circle cx="63" cy="46" r="6" fill="#524da8"/><circle cx="75" cy="38" r="6" fill="#524da8"/><circle cx="63" cy="44" r="5.6" fill="#64f8db"/><circle cx="75" cy="36" r="5.6" fill="#ff5c9e"/>
      <rect x="44" y="31" width="9" height="4" rx="2" fill="#46418d"/>`],
    quiz:['#ffdc62',`
      <path d="M35 60c0-11-12-13-12-29a25 25 0 0 1 50 0c0 16-12 18-12 29Z" fill="#ffb831"/>
      <path d="M39 59c0-13-14-17-14-28a23 23 0 0 1 46 0c0 11-14 15-14 28Z" fill="#ffe36b"/>
      <path d="M39 29a9 9 0 1 1 16 6l-7 6" fill="none" stroke="#854122" stroke-width="6" stroke-linecap="round"/><circle cx="48" cy="50" r="3.5" fill="#854122"/>
      <rect x="36" y="59" width="24" height="15" rx="5" fill="#91aaea"/><path d="M37 64h21M37 70h21" stroke="#e7eeff" stroke-width="3" stroke-linecap="round"/><path d="M41 74q7 10 14 0" fill="#7486c4"/>
      <path d="m11 10 5 6 M5 32h9m-3 21 7-6m67-37-5 6m11 16h-9m3 21-7-6" fill="none" stroke="#ffe484" stroke-width="4" stroke-linecap="round"/>`],
    qr:['#34d9b4',`
      <g transform="rotate(9 50 43)"><rect x="27" y="9" width="44" height="69" rx="9" fill="#247879"/>
      <rect x="27" y="5" width="44" height="69" rx="9" fill="#59ecd3"/><rect x="31" y="9" width="36" height="61" rx="6" fill="#1e334e"/>
      <path d="M44 14h10 M45 65h8" stroke="#bafefa" stroke-width="3" stroke-linecap="round"/>
      <path d="M36 26h10v10H36z M52 26h10v10H52z M36 42h10v10H36z M52 42h5v5h5v6h-5 M52 49v4 M62 42v.1" fill="none" stroke="#edfffa" stroke-width="3"/>
      <path d="M41 31h.1M57 31h.1M41 47h.1" stroke="#effffc" stroke-linecap="round" stroke-width="3"/></g>
      <path d="M21 27q-10 10-3 21M13 21Q-2 34 8 53M77 36q7 10-3 19m11-24q10 16-3 29" fill="none" stroke="#7cf5dd" stroke-width="3.5" stroke-linecap="round"/>`],
    duel:['#ff7186',`
      <g><path d="M13 8 29 12 70 56 60 65 17 24Z" fill="#d9e7ff"/><path d="M13 8 65 60 60 65 17 24Z" fill="#879eda"/>
      <path d="m63 59 15 15" stroke="#ad6353" stroke-width="9"/><path d="m55 68 18-18m2 26 6-6" stroke="#ffd670" stroke-width="7" stroke-linecap="round"/></g>
      <g transform="translate(96) scale(-1 1)"><path d="M13 8 29 12 70 56 60 65 17 24Z" fill="#f3f6ff"/><path d="M13 8 65 60 60 65 17 24Z" fill="#a1b9f1"/>
      <path d="m63 59 15 15" stroke="#97475b" stroke-width="9"/><path d="m55 68 18-18m2 26 6-6" stroke="#ff6f8e" stroke-width="7" stroke-linecap="round"/></g>
      <path d="m47 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffda74"/>`]
  };
  const shortcuts={
    all:'<rect x="4" y="4" width="9" height="9" rx="2"/><rect x="19" y="4" width="9" height="9" rx="2"/><rect x="4" y="19" width="9" height="9" rx="2"/><rect x="19" y="19" width="9" height="9" rx="2"/>',
    new:'<path d="m15 4 3 9 9 3-9 3-3 9-3-9-9-3 9-3z M25 2v7 M21.5 5.5h7"/>'
  };
  function categoryButton([id,label]){
    const [ink,art]=categories[id]||[];
    const icon=art?`<svg viewBox="0 0 96 84" aria-hidden="true">${art}</svg>`:
      id==='fav'?heart:`<svg viewBox="0 0 32 32" aria-hidden="true">${shortcuts[id]}</svg>`;
    return `<button type="button" data-filter="${id}" ${ink?`style="--ink:${ink}"`:''}>${icon}<span>${label}</span></button>`;
  }
  function showCategories(restoreFocus=false){
    const previous=active;
    active=null;
    const grid=$('carousel-track');
    $('carousel-dots').replaceChildren();
    grid.className='lib-directory';
    grid.innerHTML=`<nav id="library-filters" aria-labelledby="library-title">
      <h1 id="library-title">Kies een categorie</h1>
      <div class="lib-topics">${tags.filter(t=>t[2]).map(categoryButton).join('')}</div>
      <div class="lib-shortcuts">${tags.filter(t=>!t[2]).map(categoryButton).join('')}</div>
    </nav>`;
    grid.scrollTop=0;
    if(restoreFocus&&previous)grid.querySelector(`[data-filter="${previous}"]`)?.focus({preventScroll:true});
  }
  function gamesIn(category,search=''){
    const query=fold(search);
    const members=tags.find(t=>t[0]===category)[2]?.split(' ');
    const choices=category==='luck'?luckIds.map(id=>GAMES.find(g=>g.id===id)):catalog.filter(g=>{
      if(category==='all')return true;
      if(category==='fav')return favorites.has(g.id);
      if(category==='new')return g.fresh;
      return members.includes(g.id);
    });
    return choices.filter(g=>fold(g.title+' '+g.badge+' '+(aliases[g.id]||'')+(GOKSPELLEN[g.id]?' gokspellen':'')).includes(query));
  }
  function toggleFavorite(id){
    if(favorites.has(id))favorites.delete(id);else favorites.add(id);
    try{localStorage.setItem(key,JSON.stringify([...favorites]));}catch{showToast('Favorieten blijven alleen deze sessie bewaard.');}
  }
  function refresh(reset=true){
    const query=fold($('library-search').value);
    const list=gamesIn(active,query);
    $('library-count').textContent=list.length+' '+(list.length===1?'spel':'spellen');
    const grid=$('carousel-track');
    const oldTop=grid.scrollTop;
    grid.innerHTML=list.map(g=>`<article class="lib-game" style="--ink:${g.color}">
      <button class="lib-launch" data-start="${g.id}"><span class="lib-art" aria-hidden="true">${GAME_ART[g.id]||'🎮'}</span>
      <span class="lib-text"><strong>${g.title}</strong></span></button>
      <button class="lib-heart" data-heart="${g.id}" aria-pressed="${favorites.has(g.id)}" aria-label="Favoriet · ${g.title}">${heart}</button></article>`).join('')||
      `<div class="lib-empty"><strong>${active==='fav'&&!query?'Nog geen favorieten':'Geen spellen gevonden'}</strong>
      <p>${active==='fav'&&!query?'Tik op het hartje bij een spel om het hier te bewaren.':'Probeer een andere naam of categorie.'}</p>
      <button class="sub-btn" data-filter="all">Alle spellen</button></div>`;
    grid.scrollTop=reset?0:oldTop;
  }
  function openCategory(id){
    active=id;
    const tools=$('carousel-dots'),grid=$('carousel-track');
    grid.className='lib-grid';
    tools.innerHTML=`<div class="lib-row">
      <button type="button" class="lib-back" aria-label="Terug naar categorieën">← <span>Categorieën</span></button>
      <h1 tabindex="-1">${tags.find(([k])=>k===id)[1]}</h1><span id="library-count" aria-live="polite"></span>
      <label class="lib-search"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input id="library-search" placeholder="Zoek een spel" aria-label="Zoek een spel" type="search" autocomplete="off"></label>
      <button class="lib-dice" data-lucky aria-label="Kies willekeurig spel">🎲 <span>Verras me</span></button></div>`;
    tools.querySelector('.lib-back').onclick=()=>showCategories(true);
    $('library-search').oninput=()=>refresh();
    refresh();
    tools.querySelector('h1').focus({preventScroll:true});
  }
  window.buildGameLibrary=()=>{
    if(layout!=='klassiek'){
      if(!$('hub-screen').dataset.menu){
        if(layout==='spotlight')Spotlight.install();
        window.installMenu({layout,tags,categories,gamesIn,favorites,toggleFavorite});
      }
      return;
    }
    const grid=$('carousel-track');
    grid.parentNode.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const {start,filter:category,heart:id}=b.dataset;
      if(start)return openSetup(start);
      if(category)return openCategory(category);
      if(b.hasAttribute('data-lucky')){
        const options=grid.querySelectorAll('[data-start]');
        if(options.length)openSetup(options[Math.floor(Math.random()*options.length)].dataset.start);
        else showToast('Kies eerst een andere categorie.');
      }
      if(id){
        toggleFavorite(id);
        if(active==='fav')refresh(false);else b.setAttribute('aria-pressed',String(favorites.has(id)));
      }
    };
    showCategories();
  };

  // De vergelijkingspagina kan lokaal ook de eerdere menu's openen.
  const choice=new URLSearchParams(location.search).get('layout');
  const layout=location.protocol==='file:' && ['spelhal','spelbord','klassiek'].includes(choice)?choice:'spotlight';
})();
