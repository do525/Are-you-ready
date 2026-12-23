/* Extra party games: De Dealer, Presidential and Picolo. */
const EXTRA_CARD_RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const EXTRA_RANK_LABEL = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'Boer', 12: 'Vrouw', 13: 'Koning', 14: 'Aas' };
let extraGameData = null;
let extraRevealKey = '';
let extraRenderedKey = '';
let extraSelectedCards = [];

const EXTRA_PICOLO_CARDS = [
  { mode: 'warm', type: 'all', prompt: 'Iedereen met iets blauws aan neemt 2 slokken.', amount: 2 },
  { mode: 'warm', type: 'pick', prompt: 'Kies iemand die 2 slokken neemt.', amount: 2 },
  { mode: 'warm', type: 'question', prompt: 'Wat was jouw leukste vakantie? Vertel het in één minuut.' },
  { mode: 'warm', type: 'vote', prompt: 'Wie zou het eerst verdwalen zonder telefoon?' },
  { mode: 'warm', type: 'all', prompt: 'Iedereen die vandaag al koffie of thee dronk neemt 1 slok.', amount: 1 },
  { mode: 'warm', type: 'mini', prompt: 'Noem om de beurt een land. Wie stilvalt neemt 2 slokken.' },
  { mode: 'warm', type: 'question', prompt: 'Wat is een talent dat bijna niemand van jou kent?' },
  { mode: 'party', type: 'all', prompt: 'Iedereen die vandaag te laat was neemt 2 slokken.', amount: 2 },
  { mode: 'party', type: 'pick', prompt: 'De speler aan de beurt kiest iemand die 3 slokken neemt.', amount: 3 },
  { mode: 'party', type: 'vote', prompt: 'Wie vertelt volgens de groep de beste verhalen?' },
  { mode: 'party', type: 'mini', prompt: 'Noem binnen 5 seconden drie pizza toppings. Lukt het niet? Neem 2 slokken.' },
  { mode: 'party', type: 'all', prompt: 'Iedereen met sneakers deelt 1 slok uit.', amount: 1 },
  { mode: 'party', type: 'rule', prompt: 'Nieuw virus: niemand mag meer met een vinger wijzen. Wie het vergeet neemt 1 slok.' },
  { mode: 'party', type: 'question', prompt: 'Wat is je meest gênante dansmove? Doe hem voor of neem 2 slokken.' },
  { mode: 'party', type: 'all', prompt: 'Proost met de hele groep en neem samen 1 slok.', amount: 1 },
  { mode: 'spicy', type: 'vote', prompt: 'Wie heeft de meeste kans op een geheime crush vanavond?' },
  { mode: 'spicy', type: 'question', prompt: 'Wat is je stoutste onschuldige geheim?' },
  { mode: 'spicy', type: 'pick', prompt: 'Kies iemand voor een flirtende openingszin. Lachen? Jullie nemen allebei 2 slokken.', amount: 2 },
  { mode: 'spicy', type: 'rule', prompt: 'Nieuw virus: spreek met een overdreven accent tot het spel eindigt.' },
  { mode: 'spicy', type: 'vote', prompt: 'Wie zou het snelst een bericht naar een ex sturen?' },
  { mode: 'spicy', type: 'question', prompt: 'Wie aan tafel zou jij meenemen op een spontane citytrip, en waarom?' },
  { mode: 'spicy', type: 'mini', prompt: 'Geef de speler links een originele bijnaam. Geen idee? Neem 2 slokken.' },
  { mode: 'wild', type: 'mini', prompt: 'Doe een dier na. Wie het als eerste raadt mag 2 slokken uitdelen.' },
  { mode: 'wild', type: 'rule', prompt: 'Nieuw virus: je mag de komende ronde geen namen gebruiken.' },
  { mode: 'wild', type: 'all', prompt: 'Iedereen die ooit een tatoeage overwoog neemt 1 slok.', amount: 1 },
  { mode: 'wild', type: 'vote', prompt: 'Wie zou het langst overleven op een onbewoond eiland?' },
  { mode: 'wild', type: 'pick', prompt: 'Kies een drinkmaatje. Jullie nemen deze kaart samen 2 slokken.', amount: 2 },
  { mode: 'wild', type: 'mini', prompt: 'Zeg het alfabet achterstevoren zo ver je kunt. De groep bepaalt wie 2 slokken neemt.' },
  { mode: 'wild', type: 'question', prompt: 'Vertel over een spontane actie waar je achteraf om moest lachen.' },
  { mode: 'party', type: 'rule', prompt: 'Nieuw virus: voordat je drinkt, zeg je eerst “lang leve de groep”.' },
  { mode: 'warm', type: 'vote', prompt: 'Wie zou het eerst een spelregel vergeten?' },
  { mode: 'spicy', type: 'all', prompt: 'Iedereen die vandaag iemand aantrekkelijk vond neemt 1 slok.', amount: 1 },
  { mode: 'wild', type: 'mini', prompt: 'De groep kiest een categorie. Noem om de beurt iets uit die categorie; twijfel je, neem 2 slokken.' },
  { mode: 'party', type: 'pick', prompt: 'De speler rechts kiest iemand die 2 slokken neemt.', amount: 2 },
  { mode: 'warm', type: 'question', prompt: 'Welke kleine gewoonte maakt jouw dag meteen beter?' },
  { mode: 'wild', type: 'all', prompt: 'Laatste speler die de tafel aantikt neemt 2 slokken.', amount: 2 },
  { mode: 'spicy', type: 'mini', prompt: 'Geef iemand aan tafel een oprecht compliment. Iedereen anders neemt 1 slok.' }
];

function extraEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function extraRoomIsOn() {
  return Boolean(window.roomEngine?.connected && window.liveRoom?.code);
}

function extraActorIndex(data = extraGameData) {
  return Number.isInteger(data?.actorIndex) ? data.actorIndex : (Number.isInteger(data?.currentIdx) ? data.currentIdx : 0);
}

function extraActor(data = extraGameData) {
  return state.players[extraActorIndex(data)];
}

function extraTurnKey(data = extraGameData) {
  if (!data) return '';
  if (data.gameId === 'presidential') return [data.gameId, data.roundNo || 0, extraActorIndex(data), data.phase || ''].join(':');
  return [data.gameId, data.roundNo || 0, extraActorIndex(data), data.phase || '', data.trickId || 0, data.stepNo || 0, data.cardIndex ?? ''].join(':');
}

function extraCanSeeActor(data = extraGameData) {
  const actor = extraActor(data);
  if (!actor || !extraRoomIsOn()) return Boolean(actor);
  if (actor.uid) return actor.uid === window.roomEngine.authUid;
  if (window.roomSession.isHost) return Boolean(window.roomSession.hostParticipates && String(actor.name).toLowerCase() === String(window.roomSession.hostName || '').toLowerCase());
  return Boolean(window.roomSession.myParticipates && String(actor.name).toLowerCase() === String(window.roomSession.myPlayerName || '').toLowerCase());
}

function extraRevealed(data = extraGameData) {
  const key = extraTurnKey(data);
  if (key !== extraRenderedKey) {
    extraRenderedKey = key;
    extraRevealKey = '';
    extraSelectedCards = [];
  }
  return extraRevealKey === key;
}

function extraGate(data, innerHtml, heading = 'Privé voor de speler aan de beurt') {
  const actor = extraActor(data);
  if (!actor) return '<div class="prompt-card"><div class="prompt-text">Wacht op spelers…</div></div>';
  if (!extraCanSeeActor(data)) {
    return `<div class="prompt-card" style="margin:auto;text-align:center;"><div style="font-size:2.5rem;">🔒</div><div class="prompt-category">${extraEscape(actor.avatar)} ${extraEscape(actor.name)} is aan de beurt</div><div class="prompt-text" style="font-size:.9rem;">De hand en privékaart blijven verborgen op dit apparaat.</div><div style="font-size:1.6rem;letter-spacing:5px;margin:12px;">🂠 🂠 🂠</div></div>`;
  }
  if (!extraRevealed(data)) {
    return `<div class="prompt-card" style="margin:auto;max-width:480px;text-align:center;border-color:rgba(0,245,212,.45);"><div style="font-size:3rem;">🔒</div><div class="prompt-category">${extraEscape(actor.avatar)} ${extraEscape(actor.name)}</div><div class="prompt-text" style="font-size:1rem;">${heading}</div><p style="font-size:.78rem;color:var(--text-muted);">${extraRoomIsOn() ? 'Alleen jouw apparaat laat de privékaarten zien.' : 'Geef het apparaat alleen aan de speler aan de beurt.'}</p><button class="primary-btn cyan" onclick="window.revealExtraPrivateCards()">Ik ben ${extraEscape(actor.name)} — toon mijn kaarten</button></div>`;
  }
  return innerHtml;
}

window.revealExtraPrivateCards = function() {
  if (!extraCanSeeActor()) return;
  extraRevealKey = extraTurnKey();
  renderExtraPrivateGame();
};

function extraRenderStage(html) {
  const stage = document.getElementById('game-stage');
  if (!stage) return;
  stage.innerHTML = html;
  if (extraRoomIsOn() && typeof enforceMyTurnOnStage === 'function') enforceMyTurnOnStage();
}

function extraPublish() {
  if (!extraGameData) return;
  state.turnIndex = extraActorIndex(extraGameData);
  renderExtraPrivateGame();
  if (extraRoomIsOn() && window.roomSession.isHost) {
    const playersSnapshot = state.players.map(p => ({ name: p.name, avatar: p.avatar || '🦁', score: Number(p.score) || 0, uid: p.uid || null }));
    const shared = JSON.parse(JSON.stringify(extraGameData));
    const privateWrites = [];
    if (shared.gameId === 'presidential') {
      shared.handCounts = shared.hands.map(hand => hand.length);
      shared.hands = undefined;
      state.players.forEach((player, index) => {
        if (player.uid) { const hand=JSON.parse(JSON.stringify(extraGameData.hands[index])); privateWrites.push(()=>window.roomEngine.writePrivate(player.uid, { gameId: shared.gameId, gameEpoch: window.roomEngine.gameEpoch, hand, playerIndex: index })); }
      });
    } else if (shared.gameId === 'deDealer') {
      if (shared.phase === 'result') shared.card = extraGameData.card;
      else shared.card = undefined;
      shared.deck = undefined;
      const dealer = state.players[extraGameData.dealerIdx];
      if (dealer?.uid) { const card=JSON.parse(JSON.stringify(extraGameData.card)),deck=JSON.parse(JSON.stringify(extraGameData.deck)); privateWrites.push(()=>window.roomEngine.writePrivate(dealer.uid, { gameId: shared.gameId, gameEpoch: window.roomEngine.gameEpoch, card, deck })); }
    }
    const turnNumber=++window.roomEngine.turnNumber;
    const privateHandsVersion=shared.gameId==='presidential'||shared.gameId==='deDealer'?String(window.roomEngine.gameEpoch)+':'+turnNumber:null;
    const actor = state.players[extraActorIndex(extraGameData)];
    const turnUid = actor?.uid || (String(actor?.name || '').toLowerCase() === String(window.roomSession.hostName || '').toLowerCase() && window.roomSession.hostParticipates ? window.roomEngine.authUid : null);
    const room=window.roomEngine, epoch=room.gameEpoch, turnIndex=state.turnIndex;
    window.extraPublishQueue=(window.extraPublishQueue||Promise.resolve()).catch(()=>{}).then(async()=>{
      if(!room.connected||room.gameEpoch!==epoch)return;
      await Promise.all(privateWrites.map(write=>write()));
      await room.write({ gameData: shared, turnIndex, turnNumber, turnUid, playersSnapshot, privateHandsVersion });
    }).catch(() => showToast('⚠️ Spelstatus synchroniseren lukte niet. Probeer opnieuw.'));
  }
}

function extraSendAction(payload) {
  if (!extraRoomIsOn() || window.roomSession.isHost) {
    window.handlePrivateRoomGameAction(payload);
    return;
  }
  const actor = extraActor();
  if (!actor || !extraCanSeeActor()) return;
  window.roomEngine.submitAction({ type: 'privateGame', payload }).catch(() => showToast('⚠️ Zet is niet aangekomen bij de spelleider.'));
}

window.applyPrivateRoomGameData = function(data, privateData = null) {
  if (!data || data.gameId !== state.currentGameId) return;
  extraGameData = JSON.parse(JSON.stringify(data));
  if (extraGameData.gameId === 'presidential') {
    extraGameData.plays=Array.isArray(extraGameData.plays)?extraGameData.plays:[];
    extraGameData.finished=Array.isArray(extraGameData.finished)?extraGameData.finished:[];
    extraGameData.roleHistory=Array.isArray(extraGameData.roleHistory)?extraGameData.roleHistory:[];
    const handCounts = extraGameData.handCounts || [];
    extraGameData.hands = handCounts.map(() => []);
    const myIndex = state.players.findIndex(player => player.uid === window.roomEngine.authUid);
    if (myIndex >= 0 && privateData?.gameId === 'presidential' && Number(privateData.gameEpoch) === Number(window.roomEngine.gameEpoch)) extraGameData.hands[myIndex] = privateData.hand || [];
  } else if (extraGameData.gameId === 'deDealer' && privateData?.gameId === 'deDealer' && Number(privateData.gameEpoch) === Number(window.roomEngine.gameEpoch)) {
    extraGameData.card = privateData.card || extraGameData.card;
    extraGameData.deck = privateData.deck || [];
  }
  state.turnIndex = extraActorIndex(extraGameData);
  renderExtraPrivateGame();
  if (typeof enforceMyTurnOnStage === 'function') enforceMyTurnOnStage();
};

window.handlePrivateRoomGameAction = function(action) {
  if (!extraGameData || !action || action.gameId && action.gameId !== extraGameData.gameId) return;
  if (extraGameData.gameId === 'deDealer') handleDealerAction(action);
  else if (extraGameData.gameId === 'presidential') handlePresidentialAction(action);
  else if (extraGameData.gameId === 'picolo') handlePicoloAction(action);
};

function extraCardHTML(card, selected = false, click = '') {
  const tint = card.color === 'red' ? '#e11d48' : '#0f172a';
  return `<button type="button" class="mini-card ${card.color}" ${click ? `onclick="${click}"` : ''} style="width:clamp(43px,8vw,64px);height:clamp(65px,12vw,92px);font-size:1.05rem;border:2px solid ${selected ? '#00e676' : (card.color === 'red' ? '#fb7185' : '#cbd5e1')};box-shadow:${selected ? '0 0 0 3px rgba(0,230,118,.2)' : '0 5px 13px rgba(0,0,0,.28)'};cursor:${click ? 'pointer' : 'default'};"><span>${extraEscape(card.txt)}</span><span style="font-size:1.25rem;color:${tint};">${extraEscape(card.sym)}</span></button>`;
}

function renderExtraPrivateGame() {
  if (!extraGameData) return;
  if (extraGameData.gameId === 'deDealer') renderDeDealer();
  else if (extraGameData.gameId === 'presidential') renderPresidential();
  else if (extraGameData.gameId === 'picolo') renderPicolo();
}

function initDeDealer() {
  if (state.players.length < 2) { extraRenderStage('<div class="prompt-card"><div class="prompt-text">De Dealer heeft minstens 2 spelers nodig.</div></div>'); return; }
  const deck = createDeck52(false);
  const dealerIdx = Math.floor(Math.random() * state.players.length);
  const guesserIdx = (dealerIdx + 1) % state.players.length;
  extraGameData = { gameId: 'deDealer', deck, card: deck.pop(), dealerIdx, guesserIdx, actorIndex: dealerIdx, phase: 'dealerPeek', guess: null, hint: '', failedStreak: 0, roundNo: 1, stepNo: 0, result: null, history: [] };
  extraRevealKey = ''; extraRenderedKey = ''; extraSelectedCards = [];
  extraPublish();
}

function renderDeDealer() {
  const d = extraGameData;
  const dealer = state.players[d.dealerIdx];
  const guesser = state.players[d.guesserIdx];
  const actor = extraActor(d);
  const cardFace = d.card ? extraCardHTML(d.card) : '';
  let content = '';
  if (d.phase === 'dealerPeek') {
    const body = `<div data-room-private style="text-align:center;"><div class="prompt-category">KAART ALLEEN VOOR DE DEALER</div>${cardFace}<p class="prompt-text" style="font-size:.8rem;">Onthoud de kaart en geef het apparaat door aan ${extraEscape(guesser.name)}.</p><button class="primary-btn cyan" onclick="window.extraDealerAction('ready')">Verberg kaart en geef door →</button></div>`;
    content = extraGate(d, body, 'Bekijk de kaart en houd hem geheim voor de rader.');
  } else if (d.phase === 'guessOne' || d.phase === 'guessTwo') {
    const guessNumber = d.phase === 'guessOne' ? 'EERSTE GOK' : 'TWEEDE GOK';
    const choices = EXTRA_CARD_RANKS.map(rank => `<button class="preset-chip" style="padding:8px 10px;min-width:52px;" onclick="window.extraDealerAction('guess',${rank})">${EXTRA_RANK_LABEL[rank]}</button>`).join('');
    const body = `<div data-room-private><div class="prompt-category">${guessNumber}</div><p class="prompt-text" style="font-size:.95rem;">${d.phase === 'guessTwo' ? `De kaart is ${d.hint}. Doe nu nog één gok.` : 'Raad de waarde van de bovenste kaart.'}</p><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:7px;">${choices}</div></div>`;
    content = extraGate(d, body, `Geef het apparaat aan ${extraEscape(guesser.name)} om te raden.`);
  } else if (d.phase === 'dealerHint') {
    const body = `<div data-room-private style="text-align:center;"><div class="prompt-category">DE DEALER GEEFT EEN HINT</div>${cardFace}<p class="prompt-text" style="font-size:.84rem;">De eerste gok was ${extraEscape(EXTRA_RANK_LABEL[d.guess])}. Zeg of de kaart hoger of lager is.</p><div style="display:flex;justify-content:center;gap:10px;"><button class="primary-btn cyan" onclick="window.extraDealerAction('hint','higher')">Hoger ⬆️</button><button class="primary-btn cyan" onclick="window.extraDealerAction('hint','lower')">Lager ⬇️</button></div></div>`;
    content = extraGate(d, body, `Geef het apparaat aan dealer ${extraEscape(dealer.name)} voor de hint.`);
  } else {
    const isWin = d.result?.kind !== 'miss';
    const drinks = d.result?.drinks || 0;
    content = `<div class="prompt-card" style="margin:auto;text-align:center;border-color:${isWin ? '#00e676' : '#ff2a85'};"><div style="font-size:2.5rem;">${isWin ? '🎉' : '🃏'}</div><div class="prompt-category">DE KAART WAS ${extraEscape(d.card?.txt)}${extraEscape(d.card?.sym)}</div><div class="prompt-text">${extraEscape(d.result?.message || '')}</div><div style="margin:8px;font-weight:900;color:var(--neon-yellow);">${drinks ? `${drinks} slokken` : 'Goed geraden!'}</div><button class="primary-btn cyan" onclick="window.extraDealerAction('next')">Volgende speler →</button></div>`;
  }
  extraRenderStage(`<div class="turn-pill"><span>🃏</span><span>Dealer: <strong>${extraEscape(dealer.name)}</strong></span><span>Rader: <strong>${extraEscape(guesser.name)}</strong></span><span>Mislukt: ${d.failedStreak}/3</span></div>${content}`);
}

window.extraDealerAction = (action, value) => extraSendAction({ gameId: 'deDealer', action, value });

function handleDealerAction(input) {
  const d = extraGameData;
  if (!d || d.gameId !== 'deDealer') return;
  const action = input.action;
  if (d.phase === 'dealerPeek' && action === 'ready') {
    d.phase = 'guessOne'; d.actorIndex = d.guesserIdx; d.stepNo++;
  } else if ((d.phase === 'guessOne' || d.phase === 'guessTwo') && action === 'guess') {
    const rank = Number(input.value);
    if (!EXTRA_CARD_RANKS.includes(rank)) return;
    if (rank === d.card.val) {
      d.result = { kind: d.phase === 'guessOne' ? 'first' : 'second', drinks: d.phase === 'guessOne' ? 5 : 2, message: `${state.players[d.dealerIdx].name} neemt ${d.phase === 'guessOne' ? '5' : '2'} slokken!` };
      d.failedStreak = 0; d.phase = 'result'; d.actorIndex = d.dealerIdx;
    } else if (d.phase === 'guessOne') {
      d.guess = rank; d.phase = 'dealerHint'; d.actorIndex = d.dealerIdx;
    } else {
      const gap = Math.abs(d.card.val - rank);
      d.result = { kind: 'miss', drinks: Math.max(1, Math.min(5, gap)), message: `${state.players[d.guesserIdx].name} zat ernaast en neemt ${Math.max(1, Math.min(5, gap))} slokken.` };
      d.failedStreak++; d.phase = 'result'; d.actorIndex = d.dealerIdx;
    }
  } else if (d.phase === 'dealerHint' && action === 'hint' && ['higher', 'lower'].includes(input.value)) {
    d.hint = input.value === 'higher' ? 'hoger' : 'lager';
    d.phase = 'guessTwo'; d.actorIndex = d.guesserIdx; d.stepNo++;
  } else if (d.phase === 'result' && action === 'next') {
    if (d.failedStreak >= 3) {
      d.dealerIdx = (d.dealerIdx + 1) % state.players.length;
      d.failedStreak = 0;
    }
    d.guesserIdx = (d.guesserIdx + 1) % state.players.length;
    if (d.guesserIdx === d.dealerIdx) d.guesserIdx = (d.guesserIdx + 1) % state.players.length;
    if (!d.deck.length) d.deck = createDeck52(false);
    d.card = d.deck.pop(); d.guess = null; d.hint = ''; d.result = null; d.phase = 'dealerPeek'; d.actorIndex = d.dealerIdx; d.roundNo++; d.stepNo++;
  } else return;
  extraPublish();
}

function presidentialRank(card) { return card.val === 2 ? 15 : card.val; }

function makePresidentialRound(roundNo, history = [], points = {}) {
  const playersCount = state.players.length;
  let deck = createDeck52(false);
  if (playersCount > 6) deck = [...deck, ...createDeck52(false)].sort(() => Math.random() - 0.5);
  const hands = state.players.map(() => []);
  let target = 0;
  while (deck.length) { hands[target % playersCount].push(deck.pop()); target++; }
  hands.forEach(hand => hand.sort((a, b) => presidentialRank(a) - presidentialRank(b) || a.suit.localeCompare(b.suit)));
  const startIdx = Math.max(0, hands.findIndex(hand => hand.some(card => card.val === 3 && card.suit === 'C')));
  return { gameId: 'presidential', roundNo, hands, currentIdx: startIdx, actorIndex: startIdx, leadCount: 0, leadValue: 0, plays: [], lastPlayer: startIdx, passCount: 0, finished: [], trickId: 1, stepNo: 0, mustPlayThree: true, message: 'De speler met klaveren 3 begint.', roundResults: null, roleHistory: history, points };
}

function initPresidential() {
  if (state.players.length < 2) { extraRenderStage('<div class="prompt-card"><div class="prompt-text">Presidential heeft minstens 2 spelers nodig.</div></div>'); return; }
  extraGameData = makePresidentialRound(1, [], Object.fromEntries(state.players.map((_, i) => [i, 0])));
  extraRevealKey = ''; extraRenderedKey = ''; extraSelectedCards = [];
  extraPublish();
}

function nextPresidentialPlayer(from, data) {
  let idx = from;
  for (let i = 0; i < state.players.length; i++) {
    idx = (idx + 1) % state.players.length;
    if (!data.finished.includes(idx)) return idx;
  }
  return from;
}

function finishPresidentialRound(data) {
  const ranking = [...data.finished];
  const last = state.players.map((_, i) => i).find(i => !ranking.includes(i));
  if (last !== undefined) ranking.push(last);
  const roles = ranking.map((playerIdx, place) => ({ playerIdx, place: place + 1, role: place === 0 ? 'President' : (place === ranking.length - 1 ? 'Klootzak' : (place === 1 ? 'Vice-President' : (place === ranking.length - 2 ? 'Vice-Klootzak' : `Rang ${place + 1}`))) }));
  data.roundResults = roles;
  data.points[ranking[0]] = (data.points[ranking[0]] || 0) + 1;
  state.players.forEach((player, i) => { player.score = data.points[i] || 0; });
  data.phase = 'roundOver'; data.actorIndex = ranking[0]; data.stepNo++;
}

function handlePresidentialAction(input) {
  const d = extraGameData;
  if (!d || d.gameId !== 'presidential' || d.phase === 'roundOver') {
    if (d?.phase === 'roundOver' && input.action === 'nextRound') {
      const history = d.roundResults || d.roleHistory;
      const points = d.points;
      extraGameData = makePresidentialRound(d.roundNo + 1, history, points);
      extraPublish();
    } else if (d?.phase === 'roundOver' && input.action === 'giveSips') {
      const target = Number(input.value);
      if (!Number.isInteger(target) || !state.players[target]) return;
      const presidentIdx = d.roundResults?.[0]?.playerIdx;
      d.message = `👑 President ${state.players[presidentIdx]?.name} deelt 2 slokken uit aan ${state.players[target].name}!`;
      extraPublish();
    }
    return;
  }
  const idx = d.currentIdx;
  const hand = d.hands[idx];
  if (input.action === 'pass') {
    if (d.leadCount === 0) return;
    d.passCount++;
    d.message = `${state.players[idx].name} past.`;
    d.currentIdx = nextPresidentialPlayer(idx, d);
    if (d.passCount >= Math.max(1, state.players.length - d.finished.length - 1)) {
      d.message = `De slag is gebrand. ${state.players[d.lastPlayer].name} mag opnieuw beginnen.`;
      d.plays = []; d.leadCount = 0; d.leadValue = 0; d.passCount = 0; d.trickId++;
      d.currentIdx = d.finished.includes(d.lastPlayer) ? nextPresidentialPlayer(d.lastPlayer, d) : d.lastPlayer;
    }
    d.actorIndex = d.currentIdx; d.stepNo++;
    extraSelectedCards = [];
    extraPublish();
    return;
  }
  if (input.action === 'play') {
    const indices = Array.isArray(input.indices) ? [...new Set(input.indices.map(Number))] : [];
    if (!indices.length || indices.some(i => !Number.isInteger(i) || i < 0 || i >= hand.length)) return;
    const cards = indices.map(i => hand[i]);
    const value = presidentialRank(cards[0]);
    if (cards.some(card => presidentialRank(card) !== value)) return;
    if (d.mustPlayThree && !cards.some(card => card.val === 3 && card.suit === 'C')) {
      showToast('♣️ De eerste slag moet klaveren 3 bevatten.');
      return;
    }
    if (d.leadCount && (cards.length !== d.leadCount || value <= d.leadValue)) {
      showToast(`⛔ Speel ${d.leadCount} kaarten van hogere waarde, of pas.`);
      return;
    }
    if (!d.leadCount && cards.length > 4) return;
    indices.sort((a, b) => b - a).forEach(i => hand.splice(i, 1));
    d.mustPlayThree = false;
    d.plays.push({ playerIdx: idx, cards });
    d.lastPlayer = idx; d.passCount = 0; d.leadCount = cards.length; d.leadValue = value;
    const isBurn = cards.every(card => card.val === 2) || cards.length === 4;
    d.message = isBurn ? `${state.players[idx].name} brandt de stapel en mag opnieuw beginnen!` : `${state.players[idx].name} speelde ${cards.length} kaart${cards.length > 1 ? 'en' : ''}.`;
    if (!hand.length && !d.finished.includes(idx)) d.finished.push(idx);
    if (d.finished.length >= state.players.length - 1) {
      finishPresidentialRound(d);
      extraPublish();
      return;
    }
    if (isBurn) {
      d.plays = []; d.leadCount = 0; d.leadValue = 0; d.trickId++;
      d.currentIdx = d.finished.includes(idx) ? nextPresidentialPlayer(idx, d) : idx;
    } else d.currentIdx = nextPresidentialPlayer(idx, d);
    d.actorIndex = d.currentIdx; d.stepNo++;
    extraSelectedCards = [];
    extraPublish();
  }
}

function presidentialPlayLabel() {
  const count = extraSelectedCards.length;
  return count ? `Speel ${count} ${count === 1 ? 'kaart' : 'kaarten'}` : 'Speel selectie';
}

function renderPresidential() {
  const d = extraGameData;
  if (d.phase === 'roundOver') {
    const results = d.roundResults || [];
    const rows = results.map(row => `<div class="player-chip" style="justify-content:space-between;width:100%;margin:4px 0;"><span>${row.place}. ${extraEscape(state.players[row.playerIdx]?.avatar)} ${extraEscape(state.players[row.playerIdx]?.name)}</span><strong>${row.role}</strong></div>`).join('');
    const awards = extraCanSeeActor(d) ? `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:9px 0;">${state.players.map((p, i) => `<button class="preset-chip" style="padding:6px 9px;" onclick="window.extraPresidentialAction('giveSips',${i})">Deel 2 uit aan ${extraEscape(p.name)}</button>`).join('')}</div>` : '';
    extraRenderStage(`<div class="prompt-card" style="margin:auto;text-align:center;"><div class="end-medal">${Spotlight.art('prijs')}</div><div class="prompt-category">RONDE ${d.roundNo} AFGELOPEN</div>${rows}<p class="prompt-text" style="font-size:.8rem;">${extraEscape(d.message || 'President mag slokken uitdelen. De Klootzak deelt de kaarten voor de volgende ronde.')}</p>${awards}<button class="primary-btn cyan" onclick="window.extraPresidentialAction('nextRound')">Volgende ronde 🔄</button></div>`);
    return;
  }
  const idx = d.currentIdx;
  const actor = state.players[idx];
  const hand = d.hands?.[idx] || [];
  const latest = d.plays.at(-1);
  const cardFace = card => `<span>${extraEscape(card.txt)}</span><span>${extraEscape(card.sym)}</span>`;
  const onTable = latest
    ? `<div class="pres-play"><strong>${extraEscape(state.players[latest.playerIdx]?.name)}</strong>
        ${latest.cards.map(card => `<span class="mini-card ${card.color}">${cardFace(card)}</span>`).join('')}</div>`
    : `<strong>${d.mustPlayThree ? 'Begin met klaveren 3 ♣' : 'Nieuwe slag'}</strong>`;
  const history = d.plays.length > 1 ? `<details class="pres-history">
    <summary>Eerdere zetten (${d.plays.length - 1})</summary>
    ${d.plays.slice(0, -1).map(play => `<div>${extraEscape(state.players[play.playerIdx]?.name)}
      <b>${play.cards.map(card => extraEscape(card.txt + card.sym)).join(' ')}</b></div>`).join('')}
  </details>` : '';
  const counts = (d.handCounts || d.hands.map(cards => cards.length)).map((count, i) =>
    `<span>${extraEscape(state.players[i].avatar)} ${extraEscape(state.players[i].name)} · ${count} 🂠</span>`).join('');
  const hint = latest
    ? `Speel ${d.leadCount === 1 ? 'een hogere kaart' : d.leadCount + ' gelijke, hogere kaarten'} of pas.`
    : 'Kies één kaart of meerdere van dezelfde waarde.';
  const face = `<div class="pres-hand" data-room-private>
    <div class="prompt-category">Jouw hand · ${hand.length} ${hand.length === 1 ? 'kaart' : 'kaarten'}</div>
    <div class="pres-cards">${hand.map((card, i) =>
      `<button type="button" class="mini-card ${card.color}" aria-pressed="${extraSelectedCards.includes(i)}"
        aria-label="${extraEscape(card.suitName)} ${extraEscape(card.txt)}"
        onclick="window.toggleExtraPresidentCard(${i})">${cardFace(card)}</button>`).join('')}
    </div>
    <div class="pres-actions">
      <button class="primary-btn cyan" onclick="window.extraPresidentialAction('play')" ${extraSelectedCards.length ? '' : 'disabled'}>
        ${presidentialPlayLabel()}
      </button>
      ${d.leadCount ? `<button class="sub-btn" onclick="window.extraPresidentialAction('pass')">Pas</button>` : ''}
    </div>
  </div>`;
  const privatePanel = extraGate(d, face, `Geef het apparaat aan ${extraEscape(actor.name)} en tik om de hand te bekijken.`);
  extraRenderStage(`<div class="turn-pill"><span>Ronde ${d.roundNo}</span><strong>${extraEscape(actor.avatar)} ${extraEscape(actor.name)} is aan de beurt</strong><span>${d.finished.length}/${state.players.length} uit</span></div>
    <div class="pres-counts">${counts}</div>
    <div class="pres-table">
      <div class="prompt-category">Op tafel${d.passCount ? ` · ${d.passCount}× gepast` : ''}</div>
      ${onTable}
      ${d.passCount || (!latest && !d.mustPlayThree) ? `<span>${extraEscape(d.message)}</span>` : ''}
      <span>${hint}</span>
      ${history}
    </div>
    ${privatePanel}`);
}

window.toggleExtraPresidentCard = (index) => {
  if (!extraCanSeeActor() || !extraRevealed()) return;
  const card = document.querySelectorAll('.pres-cards button')[index];
  const play = document.querySelector('.pres-actions .primary-btn');
  if (!card || !play) return;
  extraSelectedCards = extraSelectedCards.includes(index) ? extraSelectedCards.filter(i => i !== index) : [...extraSelectedCards, index];
  card.setAttribute('aria-pressed', String(extraSelectedCards.includes(index)));
  play.disabled = !extraSelectedCards.length;
  play.textContent = presidentialPlayLabel();
};

window.extraPresidentialAction = (action, value) => {
  if (action === 'play') extraSendAction({ gameId: 'presidential', action, indices: extraSelectedCards });
  else extraSendAction({ gameId: 'presidential', action, value });
};

window.extraPresidentialNextRound = () => extraSendAction({ gameId: 'presidential', action: 'nextRound' });

function renderPicolo() {
  const d = extraGameData;
  if (d?.ended) return endQuestionGame();
  const actor = state.players[d.currentIdx];
  const card = d.currentCard;
  const modeNames = { mix: '🎲 Mix', warm: '🌤️ Warming-up', party: '🎉 Feest', spicy: '🌶️ Stout', wild: '🤪 Gek' };
  const modes = Object.entries(modeNames).map(([id, label]) => `<button class="preset-chip" style="padding:6px 9px;${d.mode === id ? 'border-color:#00e676;color:#00e676;background:rgba(0,230,118,.12);' : ''}" onclick="window.extraPicoloAction('mode','${id}')">${label}</button>`).join('');
  const promptType = { all: 'IEDEREEN', pick: 'KIES IEMAND', vote: 'STEMRONDE', question: 'VRAAG', mini: 'MINI-GAME', rule: 'NIEUW VIRUS' }[card.type] || 'FEESTSTAPEL';
  const resolved = d.resolved;
  let choiceHtml = '';
  if (!resolved && ['pick', 'vote'].includes(card.type)) {
    choiceHtml = `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin:10px 0;">${state.players.map((p, i) => `<button class="preset-chip" style="padding:7px 11px;" onclick="window.extraPicoloAction('choose',${i})">${extraEscape(p.avatar)} ${extraEscape(p.name)}</button>`).join('')}</div>`;
  }
  const ruleHtml = (d.activeRules || []).length ? `<div style="margin-top:8px;padding:8px;border:1px solid rgba(192,132,252,.4);border-radius:12px;background:rgba(192,132,252,.08);"><div class="prompt-category" style="color:#c084fc;">ACTIEVE VIRUSSEN</div>${d.activeRules.map((rule, i) => `<div style="font-size:.72rem;margin:4px 0;">🦠 ${extraEscape(rule)} <button class="preset-chip" style="padding:3px 6px;font-size:.6rem;" onclick="window.extraPicoloAction('breakRule',${i})">Regel gebroken?</button></div>`).join('')}</div>` : '';
  const brokenRule = d.ruleBreaker !== undefined ? `<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px;">${state.players.map((p, i) => `<button class="preset-chip" onclick="window.extraPicoloAction('violator',${i})">${extraEscape(p.avatar)} ${extraEscape(p.name)}</button>`).join('')}</div>` : '';
  const nextButton = card.type === 'rule' && !resolved
    ? `<button class="primary-btn green" onclick="window.extraPicoloAction('rule')">Activeer virus 🦠</button>`
    : ((resolved || card.type === 'all' || card.type === 'question' || card.type === 'mini')
      ? `<button class="primary-btn green" onclick="window.extraPicoloAction('next')">Volgende kaart →</button>` : '');
  extraRenderStage(`<div class="turn-pill"><span>🎉</span><span>Feeststapel • Kaart ${d.roundNo}</span><span>Beurt: <strong>${extraEscape(actor.avatar)} ${extraEscape(actor.name)}</strong></span></div><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;">${modes}</div><div class="prompt-card" style="margin:auto;text-align:center;border-color:rgba(0,230,118,.45);"><div style="font-size:2.7rem;">${card.type === 'rule' ? '🦠' : (card.type === 'vote' ? '🗳️' : (card.type === 'mini' ? '⚡' : '🍻'))}</div><div class="prompt-category" style="color:#00e676;">${promptType} • ${modeNames[card.mode]}</div><div class="prompt-text" style="font-size:1rem;">${extraEscape(card.prompt)}</div>${resolved ? `<div class="prompt-category" style="color:var(--neon-yellow);">${extraEscape(d.message)}</div>` : ''}${choiceHtml}${brokenRule}${nextButton}</div>${ruleHtml}`);
}

function drawPicoloCard(data) {
  while (data.deck.length) {
    const index = data.deck.pop();
    const card = EXTRA_PICOLO_CARDS[index];
    const key = questionIdentity(card);
    if (!key || questionHistory.has(key)) continue;
    questionHistory.add(key);
    data.currentCard = { ...card };
    data.ended = false;
    data.resolved = false;
    data.message = '';
    data.ruleBreaker = undefined;
    return;
  }
  data.ended = true;
  data.currentCard = null;
}

function initPicolo() {
  if (state.players.length < 2) { extraRenderStage('<div class="prompt-card"><div class="prompt-text">Feeststapel heeft minstens 2 spelers nodig.</div></div>'); return; }
  extraGameData = { gameId: 'picolo', currentIdx: 0, actorIndex: 0, roundNo: 1, mode: 'mix', deck: EXTRA_PICOLO_CARDS.map((_, i) => i).sort(() => Math.random() - 0.5), currentCard: null, activeRules: [], resolved: false, message: '', stepNo: 0 };
  drawPicoloCard(extraGameData);
  extraRevealKey = ''; extraRenderedKey = ''; extraSelectedCards = [];
  extraPublish();
}

function handlePicoloAction(input) {
  const d = extraGameData;
  if (!d || d.gameId !== 'picolo') return;
  if (input.action === 'mode' && ['mix', 'warm', 'party', 'spicy', 'wild'].includes(input.value)) {
    d.mode = input.value;
    d.deck = EXTRA_PICOLO_CARDS.map((_, i) => i).filter(i => input.value === 'mix' || EXTRA_PICOLO_CARDS[i].mode === input.value).sort(() => Math.random() - 0.5);
    drawPicoloCard(d); d.stepNo++;
  } else if (input.action === 'choose' && ['pick', 'vote'].includes(d.currentCard.type)) {
    const target = Number(input.value);
    if (!Number.isInteger(target) || !state.players[target]) return;
    const drinks = d.currentCard.amount || (d.currentCard.type === 'vote' ? 2 : 2);
    d.resolved = true;
    d.message = `${state.players[target].avatar} ${state.players[target].name} neemt ${drinks} slokken!`;
    if (d.currentCard.type === 'vote') d.message = `De groep koos ${state.players[target].name}. Die neemt ${drinks} slokken!`;
    d.stepNo++;
  } else if (input.action === 'rule' && d.currentCard.type === 'rule') {
    d.activeRules.push(d.currentCard.prompt.replace(/^Nieuw virus:\s*/i, ''));
    d.resolved = true; d.message = 'Virus actief tot het spel eindigt!'; d.stepNo++;
  } else if (input.action === 'breakRule' && Number.isInteger(Number(input.value)) && d.activeRules[Number(input.value)]) {
    d.ruleBreaker = Number(input.value); d.stepNo++;
  } else if (input.action === 'violator' && d.ruleBreaker !== undefined) {
    const target = Number(input.value);
    if (!state.players[target]) return;
    d.message = `${state.players[target].name} neemt 1 slok voor het breken van een virus!`;
    d.resolved = true; d.ruleBreaker = undefined; d.stepNo++;
  } else if (input.action === 'resolve') {
    d.resolved = true; d.message = 'Opdracht afgerond!'; d.stepNo++;
  } else if (input.action === 'next') {
    d.currentIdx = (d.currentIdx + 1) % state.players.length;
    d.actorIndex = d.currentIdx; d.roundNo++; d.stepNo++;
    drawPicoloCard(d);
  } else return;
  d.actorIndex = d.currentIdx;
  state.turnIndex = d.actorIndex;
  extraPublish();
}

window.extraPicoloAction = (action, value) => extraSendAction({ gameId: 'picolo', action, value });

window.extraPicoloResolve = () => extraSendAction({ gameId: 'picolo', action: 'resolve' });
