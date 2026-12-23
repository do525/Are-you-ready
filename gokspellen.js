const GOK_PAARDEN = [
  {suit:'S', sym:'♠', name:'Schoppen', color:'#67e8f9'},
  {suit:'C', sym:'♣', name:'Klaveren', color:'#86efac'},
  {suit:'H', sym:'♥', name:'Harten', color:'#fda4af'},
  {suit:'D', sym:'♦', name:'Ruiten', color:'#fde047'}
];

const GOKSPELLEN = {
  paardenrace: {id:'race', icon:'🏇', title:'Paardenrace', color:'#5de5bd', sub:'Kies je aas', rule:'Elke kaart zet de bijbehorende aas één stap vooruit. Wie haalt als eerste de finish?', options:GOK_PAARDEN.map(h => 'A'+h.sym+' '+h.name)},
  roulette: {id:'wheel', icon:'🎡', title:'Roulette', color:'#ff809d', sub:'Rood of zwart', rule:'Op welke kleur stopt de kogel? Bij groen (0) speelt iedereen gelijk.', options:['🔴 Rood','⚫ Zwart']},
  eenentwintig: {id:'twenty', icon:'🃏', title:'Eenentwintig', color:'#a8a2ff', sub:'Versla de bank', rule:'Kom dichter bij 21 dan de bank. Boven 21 verlies je. Een aas telt als 1 of 11, plaatjes als 10. De bank past vanaf 17.'},
  fruitautomaat: {id:'slots', icon:'🎰', title:'Fruitautomaat', color:'#ffba64', sub:'Drie rollen', rule:'Kies één fruitsoort. Staat die op minstens één van de drie rollen? Dan win je.', options:['🍒', '🍋', '🍇', '🍉', '🍊']},
  zeven: {id:'dice', icon:'🎲', title:'Zeven', color:'#75ccff', sub:'Gooi twee stenen', rule:'Voorspel of de som van twee dobbelstenen onder of boven 7 ligt. Precies 7 is gelijkspel.', options:['Onder 7','Boven 7']},
  balletjeBalletje: {id:'cups', icon:'🥤', title:'Balletje-balletje', color:'#fda1dc', sub:'Drie bekers', rule:'Onder welke beker ligt het gouden balletje?', options:['Links','Midden','Rechts']},
  kaartduel: {id:'duel', icon:'⚔️', title:'Kaartduel', color:'#ffd763', sub:'Hoogste kaart wint', rule:'Welke kant trekt de hoogste kaart? Aas is hoog. Bij dezelfde waarde is het gelijkspel.', options:['Links','Rechts']},
  lotto: {id:'lotto', icon:'🔮', title:'Lotto', color:'#7deaea', sub:'Vier geluksballen', rule:'Kies een getal van 1 tot 12. Je wint als het bij de vier getrokken ballen zit.', options:Array.from({length:12}, (_, i) => i + 1)},
  plinko: {id:'plinko', icon:'🟣', title:'Plinko', color:'#c7a6ff', sub:'Laat de bal vallen', rule:'In welke kleur landt de bal?', options:['🟡 Geel','🔵 Blauw','🟣 Paars']}
};

function initGokspellen() {
  const gameId = state.currentGameId;
  const game = GOKSPELLEN[gameId];
  const stage = document.getElementById("game-stage");
  const horses = GOK_PAARDEN;
  const finish = 7;
  const wheel = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const rand = n => Math.floor(Math.random() * n);
  const safe = name => String(name).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const hostOnly = 'data-room-host-only="true"';
  let points = state.mode !== 'drank';
  let phase, bets, choice, stake, deck, positions, card, bank, hand, result;
  const amount = n => n + ' ' + (points ? (n === 1 ? 'punt' : 'punten') : (n === 1 ? 'slok' : 'slokken'));
  const connected = () => window.roomEngine?.connected;
  const publish = () => {
    if (connected()) window.roomEngine.publishTurn().catch(() => showToast('Kon de spelstand niet delen.'));
  };

  function show(content) {
    const previous = stage.querySelector('[data-gok-phase]')?.dataset.gokPhase;
    stage.innerHTML = `<section class="gok" data-gok-phase="${phase}" style="--accent:${game.color}">${content}</section>`;
    if (previous !== phase) stage.scrollTop = 0;
    if (connected()) enforceMyTurnOnStage();
  }

  function start() {
    phase = 'bets';
    bets = [];
    state.turnIndex = 0;
    choice = 0;
    stake = 1;
    result = null;
    card = null;
    positions = horses.map(() => 0);
    if (['race','duel','twenty'].includes(game.id)) deck = createDeck52();
    if (game.id === 'twenty') bank = [deck.pop(), deck.pop()];
    render();
  }

  function total(cards) {
    let value = 0, aces = 0;
    for (const c of cards) {
      value += c.val === 14 ? 11 : Math.min(c.val, 10);
      if (c.val === 14) aces++;
    }
    while (value > 21 && aces > 0) { value -= 10; aces--; }
    return value;
  }

  function takeCard() {
    if (!deck.length) deck = createDeck52();
    return deck.pop();
  }

  function confirm() {
    if (game.id === 'twenty') {
      hand = [takeCard(), takeCard()];
      phase = 'hand';
      if (total(hand) < 21) { render(); return; }
    }
    record();
  }

  function record() {
    const bet = {player:currentPlayer(), choice, stake};
    if (game.id === 'twenty') {
      bet.value = total(hand);
      bet.cards = hand.map(c => c.txt + c.sym).join(' ');
    }
    bets.push(bet);
    if (bets.length < state.players.length) {
      choice = 0;
      stake = 1;
      phase = 'bets';
      nextTurn();
      render();
      return;
    }
    phase = 'reveal';
    window.Playfield?.cue(game.id==='dice'?'die':game.id==='wheel'?'coin':'card');
    if (game.id === 'race') {
      render();
      later(drawRace, 900);
    } else {
      result = drawResult();
      render();
      later(finishRound, game.id === 'plinko' ? 3000 : game.id === 'wheel' ? 2200 : 1550);
    }
  }

  function later(fn, ms) {
    setTrackedTimeout(() => {
      if (state.currentGameId === gameId && window.gokActie === act && phase === 'reveal') fn();
    }, ms);
  }

  function drawRace() {
    card = deck.pop();
    const i = horses.findIndex(h => h.suit === card.suit);
    positions[i]++;
    playTone(580, 'triangle', 0.07);
    if (positions[i] === finish) {
      result = {label:horses[i].name + ' wint!', wins:b => b.choice === i};
      finishRound();
    } else {
      render();
      later(drawRace, 1400);
    }
  }

  function drawResult() {
    switch (game.id) {
      case 'plinko': {
        const moves = Array.from({length:8},()=>rand(2));
        const slot = moves.reduce((x,v)=>x+v,0), color=slot%3;
        return {moves,slot,label:game.options[color]+' wint!',wins:b=>b.choice===color};
      }
      case 'wheel': {
        const index = rand(wheel.length);
        const red = index % 2 === 1;
        return {index, label: index ? wheel[index] + (red ? ' · Rood' : ' · Zwart') : '0 · Gelijkspel',
          tie: !index, wins:b => b.choice === (red ? 0 : 1)};
      }
      case 'dice': {
        const dice = [1+rand(6), 1+rand(6)], sum = dice[0] + dice[1];
        return {dice, label:sum === 7 ? '7 · Gelijkspel' : sum + ' · ' + (sum < 7 ? 'Onder 7' : 'Boven 7'),
          tie:sum === 7, wins:b => b.choice === (sum < 7 ? 0 : 1)};
      }
      case 'slots': {
        const reels = Array.from({length:3}, () => rand(game.options.length));
        return {reels, label:'Winnend fruit · ' + [...new Set(reels)].map(i => game.options[i]).join(' '), wins:b => reels.includes(b.choice)};
      }
      case 'cups': {
        const cup = rand(3);
        return {cup, label:'Beker ' + (cup+1) + ' · ' + game.options[cup], wins:b => b.choice === cup};
      }
      case 'lotto': {
        const pool = [...game.options];
        const balls = Array.from({length:4}, () => pool.splice(rand(pool.length),1)[0]);
        return {balls, label:'De vier geluksballen', wins:b => balls.includes(b.choice+1)};
      }
      case 'duel': {
        const cards = [deck.pop(), deck.pop()];
        const diff = cards[0].val - cards[1].val;
        return {cards, label:diff === 0 ? 'Gelijkspel' : (diff > 0 ? 'Links' : 'Rechts') + ' wint!',
          tie:diff === 0, wins:b => b.choice === (diff > 0 ? 0 : 1)};
      }
      case 'twenty': {
        while (total(bank) < 17) bank.push(takeCard());
        const value = total(bank);
        return {label:'Bank · ' + value + (value > 21 ? ' (te hoog)' : ''),
          wins:b => b.value <= 21 && (value > 21 || b.value > value),
          equal:b => b.value <= 21 && b.value === value};
      }
    }
  }

  function finishRound() {
    phase = 'done';
    for (const b of bets) {
      b.outcome = result.tie || result.equal?.(b) ? 0 : result.wins(b) ? 1 : -1;
      if (points) b.player.score = (Number(b.player.score) || 0) + b.outcome * b.stake;
    }
    if(bets.some(b=>b.outcome>0))window.Playfield?.celebrate();else window.Playfield?.cue('move');
    render();
    publish();
  }

  function raceBoard() {
    return `<div class="race-lanes">${horses.map((h,i) => `
      <div class="race-lane" style="--horse-color:${h.color}"><strong>A${h.sym}</strong><div class="race-track">
        ${Array.from({length:finish+1}, (_,j) => `<span class="race-step ${positions[i] === j ? 'occupied' : ''}">${positions[i] === j ? '🐎' : j === finish ? '🏁' : j || 'S'}</span>`).join('')}
      </div></div>`).join('')}</div>
      ${card ? `<div class="race-card-show">${renderPlayingCardHtml(card)}<strong>${card.suitName} +1</strong></div>` : ''}`;
  }

  function cardsRow(cards) {
    return `<div class="gok-cards">${cards.map(renderPlayingCardHtml).join('')}</div>`;
  }

  function plinkoBoard() {
    const colors=['#ffdb54','#53bfff','#c784ff'];
    let pins='',slots='',path='M180 11 L180 30',x=180;
    for(let i=0;i<8;i++){
      const y=40+i*28;
      for(let j=0;j<=i;j++)pins+='<circle cx="'+(180-i*18+j*36)+'" cy="'+y+'" r="4" fill="#e1edff"/>';
      if(result){
        const step=result.moves[i]?18:-18;
        path+=' q'+step/2+' -11 '+step+' 28';x+=step;
      }
    }
    for(let i=0;i<9;i++)slots+='<rect x="'+(20+36*i)+'" y="255" width="32" height="27" rx="7" fill="'+colors[i%3]+'" opacity="'+(!result||phase==='reveal'||i===result.slot?1:.4)+'"/>';
    const animation=phase==='reveal'?'<animateMotion dur="2.7s" fill="freeze" path="'+path+' L'+x+' 267"/>':'';
    return '<svg class="fp-plinko" viewBox="0 0 360 292" aria-label="Plinkobord">'+pins+slots+'<circle cx="'+(animation?0:result?x:180)+'" cy="'+(animation?0:result?267:11)+'" r="8" fill="white" stroke="#432379" stroke-width="2">'+animation+'</circle></svg>';
  }

  function board() {
    const done = phase === 'done';
    switch (game.id) {
      case 'race': return raceBoard();
      case 'plinko': return plinkoBoard();
      case 'twenty': return `<div class="gok-hand">Bank${cardsRow(done ? bank : [bank[0],null])}</div>
        ${phase === 'hand' ? `<div class="gok-hand">Jouw hand · ${total(hand)}${cardsRow(hand)}</div>` : ''}`;
      case 'duel': return cardsRow(done ? result.cards : [null,null]);
      case 'wheel': {
        const angle = 360/wheel.length;
        return `<div class="gok-wheel"><div style="--stop:${-(result?.index || 0)*angle}deg;background:conic-gradient(from ${-angle/2}deg,${wheel.map((_,i) => (i === 0 ? '#059768' : i%2 ? '#ee3453' : '#151629')+' '+(angle*i)+'deg '+(angle*(i+1))+'deg').join(',')})">
          ${wheel.map((n,i) => `<b style="transform:rotate(${angle*i}deg)">${n}</b>`).join('')}</div><i></i></div>`;
      }
      case 'slots': return `<div class="gok-reels">${(result?.reels || [0,1,2]).map((v,i) =>
        `<span><b style="--i:${i}">${game.options[v]}</b></span>`).join('')}</div>`;
      case 'dice': return `<div class="gok-dice">${(result?.dice || [5,2]).map(d => {
        const dots=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][d];
        return `<b role="img" aria-label="${d}">${dots.map(n=>`<i style="grid-area:${Math.ceil(n/3)}/${1+(n-1)%3}"></i>`).join('')}</b>`;
      }).join('')}</div>`;
      case 'cups': return `<div class="gok-cups">${[0,1,2].map(i =>
        `<div class="${result?.cup === i ? 'gok-found' : ''}"><b>${i+1}</b></div>`).join('')}</div>`;
      case 'lotto': return `<div class="gok-balls">${(result?.balls || ['?','?','?','?']).map((v,i) => `<b style="--i:${i}">${v}</b>`).join('')}</div>`;
    }
  }

  function betControls() {
    const picking = phase === 'bets';
    return `<section class="gok-form">
      <h3>${safe(currentPlayer().name)} <small>${bets.length + 1} / ${state.players.length}</small></h3>
      ${picking ? `
        ${game.options ? `<div class="gok-options gok-${game.id}-options">${game.options.map((o,i) =>
          `<button aria-pressed="${choice===i}" onclick="gokActie('pick',${i})">${o}</button>`).join('')}</div>` : ''}
        <div class="gok-stake">Inzet · ${amount(stake)}</div>
        <div class="gok-options">${[1,2,3,4,5].map(n => `<button aria-pressed="${stake===n}" onclick="gokActie('stake',${n})">${n}</button>`).join('')}</div>
        <button class="primary-btn cyan" onclick="gokActie('confirm')">${game.id === 'twenty' ? 'Kaarten delen' : 'Inzet bevestigen'} →</button>` :
        `<div class="gok-options"><button onclick="gokActie('hit')">Kaart erbij</button><button onclick="gokActie('stand')">Passen</button></div>`}
    </section>`;
  }

  function betRow(b) {
    const pick = game.id === 'twenty' ? b.value + (b.value > 21 ? ' (te hoog)' : '') : game.options[b.choice];
    let status = amount(b.stake);
    if (phase === 'done') {
      if (!b.outcome) status = 'Gelijk';
      else if (points) status = (b.outcome > 0 ? '+' : '−') + status;
      else status = b.outcome > 0 ? status + ' uitdelen' : 'Mis';
    }
    return `<div class="gok-bet" data-outcome="${b.outcome ?? ''}"><span>${safe(b.player.name)} · ${pick}${b.cards ? `<small>${b.cards}</small>` : ''}</span><b>${status}</b></div>`;
  }

  function render() {
    const playing = phase === 'bets' || phase === 'hand';
    const units = points ? '🏆 Punten' : '🥤 Slokken';
    const switchMode = phase === 'bets' && !bets.length;
    show(`${switchMode ? `<header class="gok-mode">
        <button ${hostOnly} aria-pressed="${points}" onclick="gokActie('points')">🏆 Punten</button>
        <button ${hostOnly} aria-pressed="${!points}" onclick="gokActie('sips')">🥤 Slokken</button>
      </header>` : `<header><strong>${units}</strong></header>`}
      ${playing ? `<p class="gok-hint">${game.rule}</p>` : ''}
      <div class="gok-board">${board()}</div>
      ${playing ? betControls() : `<h2 role="status">${phase === 'done' ? result.label : game.id === 'race' ? 'De race loopt…' : 'De uitslag komt eraan…'}</h2>`}
      ${bets.length ? `<div class="gok-bets">${bets.map(betRow).join('')}</div>` : ''}
      ${phase === 'done' ? `<button class="primary-btn cyan" ${hostOnly} onclick="gokActie('again')">Nog een ronde</button>` : ''}`);
  }

  function act(action, n) {
    if (state.currentGameId !== gameId || (connected() && !window.roomSession.isHost)) return;
    if (phase === 'reveal') return;
    if (phase === 'done') {
      if (action === 'again') { start(); publish(); }
    } else if (phase === 'hand') {
      if (action === 'stand') return record();
      if (action === 'hit') {
        hand.push(takeCard());
        if (total(hand) >= 21) return record();
        render();
      }
    } else {
      if ((action === 'points' || action === 'sips') && !bets.length) points = action === 'points';
      if (action === 'confirm') return confirm();
      if (action === 'pick' && game.options?.[n] !== undefined) choice = n;
      if (action === 'stake' && Number.isInteger(n) && n >= 1 && n <= 5) stake = n;
      render();
    }
  }
  window.gokActie = act;
  start();
}
