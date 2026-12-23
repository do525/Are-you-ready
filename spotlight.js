/* De volgorde per rij komt overeen met de vier illustratiebladen. */
window.Spotlight=(()=>{
  const $=id=>document.getElementById(id);
  const items=[
    'pimpampet truthOrDare vraagMaarRaak verbodenWoord thirtySeconds triviant wieBenIk charades ganzenbord krokodil vierkant mensErgerJeNiet kingsen bussen pesten rumikub',
    'hogerLager weerwolven mexen kettingreactie airhockey raadjeDraai fruitNinja kopOfMunt galgje schaken kahoot vierOpEenRij boterKaasEieren weetjes300 lingo yahtzee',
    'memory impostor deDealer presidential picolo kartRace wieZou tweeWaarheden geheimeMissie rangschik tekenen tekenketting wieSchreef minigolf zeeslag dammen',
    'domino kwartet emojiQuiz paardenrace roulette eenentwintig fruitautomaat zeven balletjeBalletje kaartduel lotto plinko prijs slot groep feest'
  ].flatMap(ids=>ids.split(' '));
  const palette=[
    'ff6e25 ff3760 ffa211 e83973  ff732a 9343ef 369ef3 ee509b  18a9a7 157ee2 894ce7 3b88f5  bf51df ed591e 634af9 14a197',
    '0ca899 714be9 e12849 f18a14  2f9ef3 f34474 0cb1b2 f28220  248cbd 7564ee f13e48 277deb  c149e9 1588ec 00a590 a241db',
    '794af5 7435c8 274edf eb3453  d231aa 4752ff ff9429 fd6d27  813dda f57424 8756f9 e84991  eb3481 06aa85 1981f5 8a50dd',
    '4083e7 ee4628 e87024 d25927  cd243c 0a9886 cd3aa5 854de4  ec462f 3961db 218cc9 8a42ee  e88920 ff6630 31a7b0 7132db'
  ].join(' ').split(/\s+/);
  const color=id=>id==='tijdbom'?'#ff481f':'#'+(palette[items.indexOf(id)]||'af51f9');
  function art(id){
    if(id==='tijdbom')return '<img class="sp-bomb" src="layouts/tijdbom.webp" alt="">';
    const idx=items.indexOf(id);
    if(idx<0)return GAME_ART[id]||'';
    const sheet=1+Math.floor(idx/16), row=Math.floor(idx/4)%4;
    const y=sheet===4?[4.4,35,67.1,100][row]:row*100/3;
    return `<span class="sp-art sheet-${sheet}" aria-hidden="true" style="background-position:${idx%4*100/3}% ${y}%"></span>`;
  }
  const tips={
    pimpampet:'Draai eerst de letter. De snelste speler die iets passends noemt, wint.',
    truthOrDare:'Kies zelf of je antwoordt of een opdracht doet. Passen mag altijd.',
    vraagMaarRaak:'Tik op de kaart voor de volgende vraag. Gebruik de knop eronder om een punt te geven.',
    verbodenWoord:'Omschrijf het begrip zonder de woorden op de kaart te noemen.',
    thirtySeconds:'Loop je vast? Probeer eerst een van de andere begrippen.',
    triviant:'Verzamel alle zes kleuren. Kijk welke kleur je nog mist voor je een richting kiest.',
    wieBenIk:'Houd het scherm van je af en stel alleen vragen waarop je ja of nee kunt zeggen.',
    charades:'Laat met je vingers zien uit hoeveel woorden je antwoord bestaat.',
    ganzenbord:'Tik op het bord om te gooien en volg de opdracht van het vak waarop je landt.',
    krokodil:'Draai de vis om een vrije tand te vinden. Druk er één per beurt in.',
    vierkant:'Na een goede gok kun je doorspelen. Met Beurt doorgeven blijven je goede kaarten open.',
    mensErgerJeNiet:'Gooi de dobbelsteen en kies een van de gemarkeerde pionnen.',
    kingsen:'Trek om de beurt een kaart. Via Buddies zie je welke afspraken nog gelden.',
    bussen:'Tik op een piramidekaart en sleep een kaart met dezelfde waarde uit je hand naar het bord.',
    pesten:'Tik op een kaart of schuif hem omhoog om te spelen. Geef het toestel door als je hand weer dicht is.',
    rumikub:'Leg reeksen of groepjes. Controleer ook de tegels die al op tafel liggen.',
    hogerLager:'Kijk naar de waarde van de open kaart en kies hoger of lager.',
    weerwolven:'Houd je rol geheim en geef de telefoon pas door zodra je kaart weer verborgen is.',
    mexen:'Bekijk de worpen op het scorebord voor je de dobbelstenen doorgeeft.',
    kettingreactie:'Noem binnen vijf seconden een passend woord en tik voor de volgende speler.',
    airhockey:'Sleep je schijf of gebruik de pijltjestoetsen. De eerste met zeven goals wint.',
    raadjeDraai:'Tik op het rad en voer de opdracht uit waar de pijl eindigt.',
    fruitNinja:'Veeg in één beweging door meerdere voorwerpen. Laat de muizen met rust.',
    kopOfMunt:'Kies een kant en laat de munt draaien.',
    galgje:'Begin met een veelgebruikte klinker. Je hebt zes fouten te besteden.',
    schaken:'Selecteer een stuk en kies een van de gemarkeerde velden.',
    kahoot:'Iedereen antwoordt op de eigen telefoon. De spelleider toont de uitslag.',
    vierOpEenRij:'Tik op een kolom. Vier op een rij telt ook diagonaal.',
    boterKaasEieren:'Het midden geeft je de meeste manieren om drie op een rij te maken.',
    weetjes300:'Lees om de beurt voor en geef iedereen tijd om te raden.',
    lingo:'Je hebt zes pogingen. De toetsen houden bij welke letters je al hebt geprobeerd.',
    yahtzee:'Tik op een dobbelsteen om die vast te houden voor de volgende worp.',
    memory:'Draai twee kaartjes om. Vind je een paar, dan mag je nog een keer. De meeste paren winnen.',
    impostor:'Geef een hint die de andere spelers herkennen zonder het woord te verklappen.',
    deDealer:'De dealer houdt de kaart verborgen tot de andere speler heeft geraden.',
    presidential:'Kies de kaarten in je hand en bevestig je zet. Je mag ook passen.',
    picolo:'Kies samen hoe rustig of gek jullie de volgende opdrachten willen maken.',
    kartRace:'Tik op Stoppen. Houd bij 0 km/u Drinken vast tot je virtuele glas leeg is. Pas dan kun je finishen!',
    wieZou:'Iedereen stemt in het geheim. Laat pas na de laatste stem de uitslag zien.',
    tweeWaarheden:'Maak de leugen net zo specifiek als de twee waarheden.',
    tijdbom:'Geef snel antwoord en tik meteen door. Niemand weet wanneer de bom afgaat.',
    geheimeMissie:'Onthoud je missie. Speel tussendoor iets anders en kom later terug met dezelfde groep.',
    rangschik:'Zet de namen in jouw volgorde en bevestig je keuze.',
    tekenen:'Begin met de grote vormen. Gebruik geen letters om het woord te verklappen.',
    tekenketting:'Wissel tekenen en beschrijven af. Bekijk de hele ketting pas aan het einde.',
    wieSchreef:'Probeer te herkennen wie het antwoord heeft geschreven.',
    minigolf:'Trek vanaf de bal naar achteren. Hoe verder je trekt, hoe harder je slaat.',
    zeeslag:'Verspreid je schepen over het veld. Na een treffer mag je nog een keer schieten.',
    dammen:'Als je kunt slaan, moet je de langste slag nemen. Ook achteruit slaan mag.',
    domino:'Leg een passende steen aan een van de twee uiteinden van de rij.',
    kwartet:'Tik op je eigen kaart en vraag een ontbrekende kaart uit die groep. Geef het toestel door als je hand weer dicht is.',
    emojiQuiz:'Zeg de afbeeldingen hardop. Welke uitdrukking of titel hoor je?',
    paardenrace:'Kies een aas. Elke omgedraaide kaart helpt de aas van dezelfde soort vooruit.',
    roulette:'Kies rood of zwart. Als de kogel op groen landt, speelt iedereen gelijk.',
    eenentwintig:'Kom dichter bij 21 dan de bank. Ga je erboven, dan verlies je.',
    fruitautomaat:'Kies één fruitsoort en kijk of die op een van de drie rollen verschijnt.',
    zeven:'Raad of de twee dobbelstenen samen boven of onder de zeven uitkomen.',
    balletjeBalletje:'Volg de beker met de bal vanaf de eerste beweging.',
    kaartduel:'Kies links of rechts. De hoogste kaart wint de ronde.',
    lotto:'Kies een getal van 1 tot 12. Er worden vier ballen getrokken.',
    plinko:'Kies de kleur van het vak waarin de bal volgens jou zal landen.'
  };
  const enabled=()=>document.body.classList.contains('spotlight');
  const current=()=>GAMES.find(g=>g.id===state.currentGameId);
  const inRoom=()=>Boolean(window.roomEngine?.connected);
  const qrOnly=id=>['kahoot','kartRace'].includes(id);
  const noMode=id=>['kahoot','kartRace','weetjes300','vierOpEenRij','boterKaasEieren','airhockey','fruitNinja','schaken','lingo','yahtzee','impostor'].includes(id);
  const playerName=p=>partyText(p.avatar)+' '+partyText(p.name);
  const controls={
    drink:'<path d="M5 7h14l-2 14H7zM13 7l1-4 5-1M6 12q3-2 6 0t6 0"/>',
    sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    full:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
    small:'<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
    cup:'<path d="M6 4h12v5a6 6 0 0 1-12 0ZM6 6H2q0 7 6 7m10-7h4q0 7-6 7m-4 2v5m-4 1h8"/>',
    edit:'<path d="m4 15 12-12 5 5-12 12-6 1zM14 5l5 5"/>',
    back:'<path d="M21 12H3m8-8-8 8 8 8"/>',
    dots:'<path d="M4 12h.2m7.7 0h.2m7.7 0h.2" stroke-width="4"/>',
    bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7z" fill="currentColor"/>'
  };
  const icon=id=>`<svg aria-hidden="true" class="sp-icon" viewBox="0 0 24 24">${controls[id]}</svg>`;
  const tag=text=>`<span class="sp-tag">${icon('bolt')}${partyText(text)}</span>`;
  function refreshSetup(){
    if(!enabled())return;
    const g=current(), n=state.players.length;
    const connected=inRoom();
    $('sp-players').innerHTML=`<span class="sp-avatar">${art('groep')}</span><span><b>${n} ${n===1?'speler':'spelers'}</b>
      <small>${state.players.map(p=>partyText(p.name)).join(' · ')||'Wacht op deelnemers'}</small></span>${icon('edit')}`;
    $('sp-players').setAttribute('aria-label','Spelers bekijken en aanpassen');
    const practice=g.id==='kartRace'&&!connected;
    $('kart-practice').hidden=!practice;
    $('sp-group-label').textContent=connected?'QR-kamer':practice?'Solo of met vrienden':qrOnly(g.id)?'Alleen QR-code':'Jullie groep';
    $('sp-players').hidden=qrOnly(g.id)&&!connected;
    $('sp-connection').hidden=qrOnly(g.id)&&!connected;
    $('sp-connection').textContent=connected?'Kamer beheren':'QR koppelen';
    $('sp-mode').hidden=noMode(g.id);
    for(const b of document.querySelectorAll('[data-sp-mode]'))b.setAttribute('aria-pressed',String(b.dataset.spMode===state.mode));
    const max={domino:4,kwartet:6}[g.id];
    const hint=g.id==='impostor'&&n<3?'Voeg nog een speler toe. Je hebt minstens drie spelers nodig.':
      ['kwartet','pesten'].includes(g.id)&&n<2?'Voor dit kaartspel heb je minstens twee spelers nodig.':
      max&&n>max?`Kies maximaal ${max} spelers voor dit spel.`:'';
    $('sp-hint').dataset.adjust=hint?'yes':'no';
    $('sp-hint').textContent=hint||(practice?'Oefen tegen drie computerrijders. Met vrienden race je via de QR-code, ieder op een eigen telefoon.':!connected&&qrOnly(g.id)?'Iedereen speelt tegelijk op een eigen telefoon. Maak een kamer en laat de anderen de QR-code scannen.':'');
    $('start-game-btn').textContent=hint?'Spelers aanpassen':!connected&&qrOnly(g.id)?'QR-kamer openen':g.id==='kartRace'?'Naar de garage':'▶  Start spel';
  }
  function scoreList(){
    const sorted=state.players.slice().sort((a,b)=>b.score-a.score);
    let place=0;
    return sorted.map((p,i)=>{
      if(!i||sorted[i-1].score!==p.score)place=i+1;
      return `<div class="sp-rank"><b>${place}</b><span>${playerName(p)}</span><strong>${Number(p.score)||0} pt</strong></div>`;
    }).join('');
  }
  let scores='';
  function refreshScore(){
    if(!enabled())return;
    const next=scoreList();
    if(next===scores)return;
    $('sp-standing').innerHTML=next;
    scores=next;
  }
  function show(id){
    if(!enabled())return;
    const g=current(), game=id==='game-screen', setup=id==='setup-screen';
    const stage=$('game-stage');
    scoreObserver.disconnect();
    $('sp-tools').hidePopover();
    if(!game&&!setup)return;
    const screen=$(id);
    screen.dataset.game=g.id;
    screen.style.setProperty('--beam',color(g.id));
    const tile=items.indexOf(g.id);
    if(tile!==-1){
      screen.style.setProperty('--card-sheet',`url("assets/spotlight/set-${1+Math.floor(tile/16)}.webp")`);
      screen.style.setProperty('--card-position',`${tile%4*100/3}% ${Math.floor(tile/4)%4*100/3}%`);
    }
    if(setup){
      $('setup-art').innerHTML=art(g.id);
      $('sp-badge').innerHTML=tag(g.badge);
      $('setup-title').classList.toggle('long',g.title.length>15);
      $('sp-intro').innerHTML=partyText(tips[g.id]);
      refreshSetup();
      return;
    }
    $('sp-emblem').innerHTML=art(g.id);
    $('sp-game-art').innerHTML=art(g.id==='tijdbom'?'prijs':g.id);
    $('sp-game-tip').textContent=tips[g.id];
    $('sp-game-type').innerHTML=tag(g.badge);
    $('sp-again').hidden=inRoom();
    screen.classList.toggle('sp-local-mode',!noMode(g.id));
    refreshScore();
    scoreObserver.observe(stage,{childList:true,subtree:true,characterData:true});
    stage.scrollTop=0;
    if(window.roomSession?.isHost!==false)window.Spotlight.onSelect?.(g.id);
  }
  let queued=false;
  const scoreObserver=new MutationObserver(()=>{
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;refreshScore();});
  });
  function syncTools(){
    const full=Boolean(document.fullscreenElement);
    $('sp-full').hidden=!document.fullscreenEnabled;
    $('sp-full').innerHTML=icon(full?'small':'full')+(full?'Kleiner scherm':'Volledig scherm');
    $('sp-sound').innerHTML=icon(state.soundOn?'sound':'mute')+(state.soundOn?'Geluid uitzetten':'Geluid aanzetten');
  }
  function confirmAction(title,text,label,action){
    const dialog=$('sp-confirm');
    $('sp-confirm-title').textContent=title;
    $('sp-confirm-text').textContent=text;
    $('sp-ok').textContent=label;
    $('sp-ok').onclick=()=>{dialog.close();action();};
    dialog.showModal();
  }
  function install(){
    document.body.classList.add('spotlight');
    document.querySelector('.ready-art').innerHTML=`<div>${art('feest')}</div><i>${art('tijdbom')}</i><i>${art('minigolf')}</i><i>${art('mexen')}</i>`;
    const setup=$('setup-screen'), scroll=setup.querySelector('.setup-scroll'), hero=scroll.querySelector('.setup-header');
    hero.querySelector('#setup-title').insertAdjacentHTML('beforebegin','<div id="sp-badge"></div>');
    const panel=document.createElement('div');
    panel.className='sp-settings';
    setup.append(hero,panel);
    panel.append(scroll,$('kart-practice'),$('start-game-btn'));
    scroll.insertAdjacentHTML('afterbegin',`
      <div class="sp-roster">
        <div class="sp-between"><h2 id="sp-group-label"></h2><button id="sp-connection"></button></div>
        <button id="sp-players" aria-haspopup="dialog"></button>
        <p id="sp-hint" role="status"></p>
      </div>
      <div id="sp-mode">
        <h2>Spelmodus</h2>
        <div class="sp-modes">
          <button data-sp-mode="punten">${icon('cup')} Punten</button>
          <button data-sp-mode="drank">Slokken</button>
        </div>
      </div>`);
    scroll.insertAdjacentHTML('beforeend',`<aside class="sp-how"><h2>Zo speel je</h2><p id="sp-intro"></p></aside>`);
    $('sp-players').onclick=openPlayersModal;
    $('sp-connection').onclick=()=>window.openQrModal();
    for(const button of scroll.querySelectorAll('[data-sp-mode]')){
      button.onclick=()=>{
        if(state.mode!==button.dataset.spMode)window.toggleGlobalGameMode();
        refreshSetup();
      };
    }
    const game=$('game-screen');
    $('game-back-btn').innerHTML=icon('back');
    $('active-game-title').insertAdjacentHTML('beforebegin','<span id="sp-emblem"></span>');
    $('score-btn').innerHTML=icon('cup')+'<span>Stand</span>';
    game.querySelector('.top-actions').insertAdjacentHTML('beforeend',`
      <button class="circle-icon-btn" title="Spelopties" aria-label="Spelopties" popovertarget="sp-tools">${icon('dots')}</button>
      <div id="sp-tools" popover>
        <button id="sp-sound"></button>
        <label class="sp-volume" for="sp-volume">Volume <output id="sp-level" for="sp-volume"></output>
          <input id="sp-volume" type="range" min="1" max="100" step="1" aria-label="Volume van het spel">
        </label>
        <button id="sp-full"></button>
        <button id="sp-again">↻ &nbsp; Opnieuw instellen</button>
      </div>`);
    game.insertAdjacentHTML('beforeend',`
      <aside class="sp-side">
        <div id="sp-game-art" aria-hidden="true"></div>
        <div id="sp-game-type"></div>
        <p id="sp-game-tip"></p>
        <div class="sp-scores">
          <h2>${icon('cup')} Tussenstand</h2>
          <div id="sp-standing"></div>
        </div>
      </aside>`);
    document.body.insertAdjacentHTML('beforeend',`<dialog id="sp-confirm" aria-labelledby="sp-confirm-title">
      <h2 id="sp-confirm-title"></h2><p id="sp-confirm-text"></p>
      <form method="dialog"><button class="sub-btn" autofocus>Annuleren</button><button type="button" class="primary-btn" id="sp-ok"></button></form>
    </dialog>`);
    $('sp-tools').addEventListener('beforetoggle',e=>{
      if(e.newState==='open'){syncTools();$('sp-again').hidden=inRoom();}
    });
    $('sp-sound').onclick=()=>{window.toggleSoundMute();syncTools();};
    $('sp-full').onclick=async()=>{
      $('sp-tools').hidePopover();
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{showToast('Volledig scherm is niet beschikbaar.');}
    };
    $('sp-again').onclick=()=>{
      $('sp-tools').hidePopover();
      if(inRoom())return;
      confirmAction('Opnieuw instellen?','De huidige ronde stopt. De punten in de tussenstand blijven staan.','Instellen',()=>openSetup(state.currentGameId));
    };
    $('game-mode-toggle-btn').onclick=()=>{
      if(inRoom()&&!window.roomSession.isHost)return;
      const mode=state.mode==='drank'?'punten':'slokken';
      confirmAction('Wisselen naar '+mode+'?','Hiermee begin je een nieuwe ronde.','Wisselen',()=>window.toggleGlobalGameMode());
    };
    $('rules-modal-title').insertAdjacentHTML('beforebegin','<span class="sp-avatar" id="sp-rules-art"></span>');
    $('score-modal').querySelector('.modal-card>div').insertAdjacentHTML('afterbegin',`<span class="sp-avatar">${art('prijs')}</span>`);
    const rosterObserver=new MutationObserver(()=>{
      if(setup.classList.contains('active'))refreshSetup();
    });
    for(const id of ['players-modal','qr-modal'])rosterObserver.observe($(id),{attributes:true,attributeFilter:['class']});
    document.addEventListener('keydown',e=>{
      if(!game.classList.contains('active')||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.defaultPrevented||
        e.target.closest('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open],:popover-open,.modal-backdrop.open,#game-stage [role=dialog]'))return;
      const key=e.key.toUpperCase(), id=state.currentGameId;
      if(id==='airhockey'&&/^(ARROW(LEFT|UP|DOWN|RIGHT)|[WASD])$/.test(key)){
        e.preventDefault();$('ah-canvas')?.movePaddle?.(key);return;
      }
      if(e.repeat||$('game-stage').dataset.turnLocked==='true')return;
      if(id==='lingo'&&/^(BACKSPACE|ENTER|[A-Z])$/.test(key)&&document.querySelector('.lingo-keys')){
        e.preventDefault();upgradeDraftKey(key==='BACKSPACE'?'⌫':key==='ENTER'?'OK':key);return;
      }
      if(id==='galgje'&&/^[A-Z]$/.test(key)){
        const keyButton=[...game.querySelectorAll('button[onclick^="guessHangman"]')].find(b=>b.textContent===key);
        keyButton?.click();return;
      }
      if(id==='vierOpEenRij'&&/^[1-7]$/.test(key))game.querySelectorAll('.up-col')[Number(key)-1]?.click();
      if(e.target.closest('button,[role=button],a,canvas'))return;
      if(key===' '||key==='ENTER'){
        const target=id==='pimpampet'?game.querySelector('.wheel-stage'):game.querySelector('.fp-btn[data-op=pass],.fp-btn[data-op=ignite],.prompt-card[onclick]');
        if(target){e.preventDefault();target.click();}
      }
    });
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open],:popover-open'))return;
      const open=[...document.querySelectorAll('.modal-backdrop.open')].at(-1);
      if(!open)return;
      if(open.id==='players-modal')closePlayersModal();
      else if(open.id==='qr-modal')window.closeQrModal();
      else if(['rules-modal','score-modal','char-picker-modal'].includes(open.id))open.classList.remove('open');
    });
  }
  const modeLabel=drinks=>drinks?icon('drink')+' <span>Slokken</span>':icon('bolt')+' <span>Punten</span>';
  return {install,show,art,color,tips,scoreList,refreshScore,enabled,confirmAction,modeLabel};
})();
