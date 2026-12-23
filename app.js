/* =========================
   js/app.js
   Hoofdbesturing, Audio, Carrousel & Setup (1 apparaat + multi-device)
   ========================= */
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

function playTone(freq = 520, type = 'sine', dur = 0.12, gainVal = 0.12) {
  if (!state.soundOn) return;
  try {
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(Playfield.output());
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

function playAlarmBellSound() {
  [880, 1174, 1567].forEach((f, idx) => setTimeout(() => playTone(f, 'triangle', 0.25, 0.14), idx * 90));
}

function playExplosionSound() {
  [160, 110, 75].forEach((f, idx) => setTimeout(() => playTone(f, 'sawtooth', 0.28, 0.18), idx * 70));
}

let questionHistory = new Set();

function questionIdentity(item) {
  let value = item;
  if (Array.isArray(item)) value = typeof item[0] === 'boolean' ? item[1] : JSON.stringify(item);
  else if (item && typeof item === 'object') value = item.text ?? item.question ?? item.q ?? item.prompt ?? item.word ?? item.value ?? JSON.stringify(item);
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase('nl-NL').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim();
}
function resetQuestionSession() {
  questionHistory = new Set();
  state.usedItems = {};
  state.questionGameEnded = false;
}
function hasUnusedQuestion(poolKey, list) {
  if (!Array.isArray(list)) return false;
  const used = state.usedItems[poolKey] || [];
  return list.some((item, i) => !used.includes(i) && questionIdentity(item) && !questionHistory.has(questionIdentity(item)));
}
function drawUnique(poolKey, list) {
  if (!Array.isArray(list) || state.questionGameEnded) return null;
  const used = state.usedItems[poolKey] || [];
  const seen = new Set(questionHistory);
  const available = [];
  list.forEach((item, i) => {
    const key = questionIdentity(item);
    if (!used.includes(i) && key && !seen.has(key)) { seen.add(key); available.push(i); }
  });
  if (!available.length) return null;
  const index = available[Math.floor(Math.random() * available.length)];
  state.usedItems[poolKey] = [...used, index];
  questionHistory.add(questionIdentity(list[index]));
  return list[index];
}
function endQuestionGame() {
  state.questionGameEnded = true;
  clearActiveTimers();
  document.getElementById('goose-action-modal')?.classList.remove('open');
  document.getElementById('goose-dice-overlay')?.classList.remove('show');
  const stage = document.getElementById('game-stage');
  if (stage) stage.innerHTML = `<div class="prompt-card" style="gap:12px;text-align:center;">
    <div class="end-medal">${Spotlight.art(state.currentGameId)}</div>
    <div class="prompt-category">SPEL AFGELOPEN</div>
    <div class="prompt-text">Alle beschikbare vragen of kaarten zijn geweest.</div>
    <p>Er worden geen vragen herhaald in dit potje.</p>
  </div>
  <button class="primary-btn cyan" data-room-host-only="true" onclick="openSetup(state.currentGameId)">Nieuw potje</button>
  <button class="sub-btn" data-room-host-only="true" onclick="enterHub()">Terug naar games</button>`;
}


function currentPlayer() {
  return state.players[state.turnIndex % state.players.length];
}

function nextTurn() {
  state.turnIndex = (state.turnIndex + 1) % state.players.length;
  if (window.roomEngine && window.roomEngine.connected && window.roomSession.isHost) {
    window.roomEngine.publishTurn();
  }
  if (typeof enforceMyTurnOnStage === 'function') {
    setTimeout(enforceMyTurnOnStage, 30);
  }
}

function awardAndAdvanceQuestion() {
  addPointsToCurrent(state.mode === 'punten' ? 1 : 2);
  nextTurn();
  if (state.currentGameId === 'vraagMaarRaak') return renderVraagMaarRaak();
  if (state.currentGameId === 'wieBenIk') return renderWieBenIk();
  if (state.currentGameId === 'charades') return renderPromptDeck('charades', '🎭 WIE DOE IK NA?', '#ff2a85');
}
function addPointsToCurrent(pts = 1) {
  const p = currentPlayer();
  if (state.mode === 'punten') {
    p.score += pts;
    showToast(`🏆 +${pts} punt${pts > 1 ? 'en' : ''} voor ${p.name}!`);
  } else {
    showToast(`🍻 ${p.name} mag ${pts} slok${pts > 1 ? 'ken' : ''} uitdelen!`);
  }
}

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2500);
}

let activeTimers = [];
function clearActiveTimers() {
  activeTimers.forEach(id => { clearInterval(id); clearTimeout(id); cancelAnimationFrame(id); });
  activeTimers = [];
}

function requestTrackedAnimationFrame(callback) {
  let frameId;
  frameId = requestAnimationFrame((time) => {
    const index = activeTimers.indexOf(frameId);
    if (index >= 0) activeTimers.splice(index, 1);
    callback(time);
  });
  activeTimers.push(frameId);
  return frameId;
}

function setTrackedTimeout(callback, delay) {
  let timerId;
  timerId = setTimeout(() => {
    const index = activeTimers.indexOf(timerId);
    if (index >= 0) activeTimers.splice(index, 1);
    callback();
  }, delay);
  activeTimers.push(timerId);
  return timerId;
}

function showScreen(id) {
  document.querySelector('.play-sparks')?.remove();
  if(id!=='game-screen')document.querySelector('#game-stage .end-stage')?.remove();
  if(id!=='game-screen' && window.Festival?.active()) Festival.leave();
  if (typeof releaseGameWebGL === 'function') releaseGameWebGL();
  if (id !== 'game-screen' && state.currentGameId === 'kartRace' && document.getElementById('game-screen')?.classList.contains('active')) {
    window.stopKartRace?.();
    if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.prepareGameStart().catch(() => {});
  }
  clearActiveTimers();
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
    s.inert = s.id !== id;
  });
  const target = document.getElementById(id);
  if (id === 'game-screen') {
    const game = GAMES.find(g => g.id === state.currentGameId);
    target.dataset.game = state.currentGameId;
    target.style.setProperty('--game-color', game?.color || '#00f5d4');
    document.getElementById('game-stage').scrollTop = 0;
  }
  if (target) target.classList.add('active');
  Spotlight.show(id);
  if(id==='game-screen')Playfield.cue('start');
}

window.enterHub = function() {
  playTone(620, 'triangle', 0.14);
  if(document.getElementById('splash-screen').classList.contains('active') && document.querySelector('.library .lib-grid')) buildGameLibrary();
  showScreen('hub-screen');
};

window.toggleSoundMute = function(btnEl) {
  state.soundOn = !state.soundOn;
  Playfield.sync();
  if(state.soundOn)Playfield.cue('tap');
  const target = btnEl || document.getElementById('sound-toggle-btn');
  if (target) {
    target.textContent = state.soundOn ? '🔊' : '🔇';
    target.setAttribute('aria-pressed', String(state.soundOn));
  }
  showToast(state.soundOn ? 'Geluid aan 🔊' : 'Geluid uit 🔇');
};

window.syncGlobalModeButtons = function() {
  const isDrank = state.mode === 'drank';
  const hubBtn = document.getElementById('global-mode-toggle-btn');
  const gameBtn = document.getElementById('game-mode-toggle-btn');
  if (hubBtn) {
    hubBtn.textContent = isDrank ? '🥤 Slokken' : '🏆 Punten';
    hubBtn.style.borderColor = isDrank ? 'var(--neon-pink)' : 'var(--neon-cyan)';
    hubBtn.style.color = isDrank ? '#ff85b8' : 'var(--neon-cyan)';
  }
  if (gameBtn) {
    gameBtn.innerHTML = window.Spotlight?.enabled() ? Spotlight.modeLabel(isDrank)
      : isDrank ? '🍻 <span>Drank</span>' : '🏆 <span>Normaal</span>';
    gameBtn.title = isDrank ? 'Drankmodus · wissel naar punten' : 'Puntenmodus · wissel naar slokken';
    gameBtn.setAttribute('aria-label', gameBtn.title);
    gameBtn.style.borderColor = isDrank ? 'var(--neon-pink)' : 'var(--neon-cyan)';
    gameBtn.style.color = isDrank ? '#ff85b8' : 'var(--neon-cyan)';
  }
};

window.toggleGlobalGameMode = function() {
  if(window.roomEngine?.connected&&!window.roomSession.isHost)return showToast('De spelleider kiest de spelmodus.');
  state.mode = (state.mode === 'drank') ? 'punten' : 'drank';
  window.syncGlobalModeButtons();
  showToast(state.mode === 'drank' ? '🍻 Drank Game Modus actief!' : '🏆 Normale Game Modus actief!');
  const gameScreen = document.getElementById('game-screen');
  if (gameScreen && gameScreen.classList.contains('active')) startCurrentGame();
};

window.openAllGamesOverview = function() {
  const panel = document.getElementById('all-games-modal-panel');
  const grid = document.getElementById('all-games-modal-grid');
  if (grid) {
    grid.innerHTML = GAMES.map((g, idx) => `
      <div class="quick-game-tile" style="border-color:${g.color}55;" onclick="event.stopPropagation();closeAllGamesOverview();openSetup('${g.id}')">
        <span class="quick-tile-num" style="color:${g.color};">#${idx + 1}</span>
        ${GAME_ART[g.id] || ''}
        <div class="quick-tile-name">${g.title}</div>
      </div>
    `).join('');
  }
  if (panel) panel.classList.add('open');
  if (grid) grid.scrollTop = 0;
};

window.closeAllGamesOverview = function() {
  document.getElementById('all-games-modal-panel')?.classList.remove('open');
};

function renderCarousel() {
  buildGameLibrary();
}

function openRules(gameId) {
  const g = GAMES.find(x => x.id === gameId) || GAMES[0];
  if(Spotlight.enabled())document.getElementById('sp-rules-art').innerHTML=Spotlight.art(g.id);
  document.getElementById('rules-modal-title').textContent = `${g.title} — Spelregels`;
  document.getElementById('rules-modal-text').textContent = g.rules;
  document.getElementById('rules-modal').classList.add('open');
}

function openSetup(gameId) {
  // Alleen blokkeren als je in een QR-kamer zit als gast (niet de host)
  if (window.liveRoom && window.liveRoom.code && window.roomSession && !window.roomSession.isHost) {
    showToast('👑 Alleen de spelleider (Host) kiest het spel!');
    return;
  }

  resetQuestionSession();
  state.currentGameId = gameId;
  const g = GAMES.find(x => x.id === gameId) || GAMES[0];
  document.getElementById('setup-art').innerHTML = GAME_ART[gameId] || '';
  document.getElementById('setup-title').textContent = g.title;
  const sub = document.getElementById('setup-sub');
  sub.textContent = g.sub;
  document.getElementById('kart-practice').hidden=gameId!=='kartRace'||!!window.roomEngine?.connected;
  if(g.fresh || GOKSPELLEN[gameId] || gameId==='pesten'){
    const info=document.createElement('small');
    info.className='fp-setup-info';
    const count = GOKSPELLEN[gameId]?'Punten of slokken':{domino:'2–4 spelers',kwartet:'2–6 spelers',dammen:'1 tegen 1',zeeslag:'1 tegen 1',minigolf:'Vanaf 1 speler',emojiQuiz:'Vanaf 1 speler'}[gameId]||'Vanaf 2 spelers';
    info.textContent = count + (window.roomEngine?.connected?' · QR-kamer':['kwartet','pesten'].includes(gameId)?' · Doorgeven of QR':' · Eén scherm of QR');
    if(['zeeslag','dammen'].includes(gameId)&&state.players.length>2)info.textContent+=' · Bij een duel spelen de eerste twee spelers.';
    sub.append(info);
  }

  const modeSection = document.getElementById('mode-section');
  const hasOpponentMode = ['airhockey', 'vierOpEenRij', 'boterKaasEieren','dammen'].includes(gameId) && !window.roomEngine?.connected;
  if (modeSection) modeSection.style.display = hasOpponentMode ? 'block' : 'none';
  if (hasOpponentMode) {
    const selectedMode = gameId === 'airhockey' ? (state.airhockeyAiMode || 'ai') : (state.vsAiMode || 'ai');
    document.getElementById('mode-punten')?.classList.toggle('selected', selectedMode === 'ai');
    document.getElementById('mode-drank')?.classList.toggle('selected', selectedMode === 'pvp');
  }
  const isFacts = gameId === 'weetjes300';
  document.getElementById('fact-modes').hidden = !isFacts;
  document.getElementById('start-game-btn').hidden = isFacts;
  document.getElementById('start-game-btn').disabled = false;
  document.getElementById('setup-screen').classList.toggle('fact-setup', isFacts);
  document.getElementById('setup-screen').classList.toggle('vmr-setup', gameId === 'vraagMaarRaak');

  document.getElementById('quiz-themes-section').style.display=gameId==='kahoot'?'block':'none';
  if(gameId==='kahoot')window.renderQuizThemePicker?.();
  document.getElementById('vmr-categories-section').style.display = gameId === 'vraagMaarRaak' ? 'block' : 'none';
  document.getElementById('memory-count-section').style.display = gameId === 'memory' ? 'block' : 'none';
  document.getElementById('booimit-variant-section').style.display = gameId === 'booimit' ? 'block' : 'none';
  document.getElementById('verboden-diff-section').style.display = gameId === 'verbodenWoord' ? 'block' : 'none';
  document.getElementById('raadje-custom-section').style.display = gameId === 'raadjeDraai' ? 'block' : 'none';

  if (gameId === 'vraagMaarRaak') renderVmrCategorySelector();
  if (gameId === 'raadjeDraai') renderRaadjeSetup();

  const settings = document.querySelector('#setup-screen .setup-scroll');
  settings.scrollTop = 0;
  settings.classList.toggle('simple-setup', !isFacts && ![...settings.querySelectorAll(':scope > .section-box')].some(s => s.style.display !== 'none'));
  showScreen('setup-screen');
}

let vmrGroup = 'basis';
function renderVmrCategorySelector() {
  const grid = document.getElementById('vmr-cat-grid');
  grid.innerHTML = VMR_CATEGORIES.filter(c => (c.group || 'basis') === vmrGroup).map(c => `
    <button class="vmr-cat-chip" type="button" data-vmr-cat="${c.id}">
      <span aria-hidden="true">${c.emoji}</span><span>${c.name.replace('Jeugdsentiment','Jeugd&shy;sentiment')}</span>
    </button>`).join('');
  updateVmrSelection();
}

function updateVmrSelection() {
  const selected = new Set(state.vmrSelectedCats);
  for (const button of document.querySelectorAll('[data-vmr-group]')) {
    const group = button.dataset.vmrGroup;
    const categories = VMR_CATEGORIES.filter(c => (c.group || 'basis') === group);
    const count = categories.filter(c => selected.has(c.id)).length;
    button.querySelector('span').textContent = count + '/' + categories.length;
    button.setAttribute('aria-pressed', String(vmrGroup === group));
  }
  for (const button of document.querySelectorAll('[data-vmr-cat]')) {
    const active = selected.has(button.dataset.vmrCat);
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  document.getElementById('vmr-count').textContent = selected.size ? selected.size + ' gekozen' : 'Kies minimaal 1';
  document.getElementById('vmr-toggle-all-btn').disabled = selected.size === VMR_CATEGORIES.length;
  document.getElementById('vmr-clear').disabled = !selected.size;
  document.getElementById('start-game-btn').disabled = !selected.size;
}

function setupVmrPicker() {
  for (const button of document.querySelectorAll('[data-vmr-group]')) {
    button.onclick = () => {
      vmrGroup = button.dataset.vmrGroup;
      renderVmrCategorySelector();
    };
  }
  document.getElementById('vmr-cat-grid').onclick = event => {
    const id = event.target.closest('[data-vmr-cat]')?.dataset.vmrCat;
    if (!id) return;
    const selected = state.vmrSelectedCats;
    if (selected.includes(id)) selected.splice(selected.indexOf(id), 1);
    else selected.push(id);
    updateVmrSelection();
  };
  document.getElementById('vmr-toggle-all-btn').onclick = () => {
    state.vmrSelectedCats = VMR_CATEGORIES.map(c => c.id);
    updateVmrSelection();
  };
  document.getElementById('vmr-clear').onclick = () => {
    state.vmrSelectedCats = [];
    updateVmrSelection();
  };
  const select = document.getElementById('custom-q-cat-select');
  for (const c of VMR_CATEGORIES) {
    select.add(new Option(c.emoji + ' ' + c.name + (c.id === 'nooitHebIkOoit' ? ' (18+)' : ''), c.id));
  }
  select.value = 'nooitHebIkOoit';
}

let editingPlayer = null;
function editPlayer(player) {
  editingPlayer = player;
  const input = document.getElementById('player-name-input');
  input.value = player?.name || '';
  state.selectedAvatar = player?.avatar || AVATARS[0];
  document.getElementById('selected-char-btn-icon').textContent = state.selectedAvatar;
  const save = document.getElementById('add-player-btn');
  save.textContent = player ? '✓' : '+';
  save.setAttribute('aria-label', player ? 'Wijzigingen opslaan' : 'Speler toevoegen');
  document.getElementById('cancel-player-edit').hidden = !player;
  if (player) input.select();
}

function openPlayersModal() {
  editPlayer(null);
  renderPlayerChips();
  document.getElementById('players-modal').classList.add('open');
  document.querySelector('#players-modal .circle-icon-btn').focus();
}

function closePlayersModal() {
  document.getElementById('players-modal').classList.remove('open');
  (document.querySelector('#setup-screen.active #sp-players')||document.getElementById('players-btn')).focus();
}

function renderPlayerChips() {
  const inRoom=Boolean(window.roomEngine?.connected && window.liveRoom?.code);
  document.getElementById('local-roster').hidden = inRoom;
  document.getElementById('room-roster-hint').hidden = !inRoom;
  document.getElementById('player-count-badge').textContent = state.players.length;
  const list = document.getElementById('player-chips');
  list.replaceChildren();
  state.players.forEach((player, index) => {
    const row = document.createElement('div');
    row.className = 'player-chip';
    const name = document.createElement(inRoom ? 'span' : 'button');
    name.textContent = player.avatar + '  ' + player.name;
    if (!inRoom) {
      name.type = 'button';
      name.onclick = () => editPlayer(player);
      name.setAttribute('aria-label', player.name + ' wijzigen');
    }
    row.append(name);
    if (!inRoom && state.players.length > 2) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'chip-remove';
      remove.setAttribute('aria-label', player.name + ' verwijderen');
      remove.textContent = '✕';
      remove.onclick = () => removePlayer(index);
      row.append(remove);
    }
    list.append(row);
  });
}

window.removePlayer = (idx) => {
  if(window.roomEngine?.connected) return;
  if (state.players.length <= 2) return;
  if (editingPlayer === state.players[idx]) editPlayer(null);
  state.players.splice(idx, 1);
  renderPlayerChips();
};

window.openCharPickerModal = () => {
  const grid = document.getElementById('char-picker-30-grid');
  if (grid) {
    grid.innerHTML = AVATARS.map(av => `<button type="button" onclick="state.selectedAvatar='${av}';document.getElementById('selected-char-btn-icon').textContent='${av}';document.getElementById('char-picker-modal').classList.remove('open');" style="height:44px;border-radius:12px;border:1.5px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.05);font-size:1.35rem;cursor:pointer;">${av}</button>`).join('');
  }
  document.getElementById('char-picker-modal').classList.add('open');
};

function addPlayerFromInput() {
  if(window.roomEngine?.connected){showToast('Gebruik QR Koppel om spelers toe te voegen.');return;}
  const inp = document.getElementById('player-name-input');
  const val = inp.value.trim();
  if (!validPlayerName(val)) { showToast('Kies een naam van maximaal 16 tekens zonder speciale tekens.'); return; }
  const profile = { name: val, avatar: state.selectedAvatar || '🦁' };
  if (editingPlayer) Object.assign(editingPlayer, profile);
  else state.players.push({ ...profile, score: 0 });
  editPlayer(null);
  renderPlayerChips();
  inp.focus();
}

window._baseStartCurrentGame = function() {
  if (state.currentGameId === 'kahoot') { window.roomSession.kahootIndex = 0; window.roomSession.kahootRevealed = false; window.roomSession.kahootAnswers = {}; window.roomSession.myKahootChoice = null; }
  if (['stemRonde', 'wieVanDeTwee'].includes(state.currentGameId)) { window.roomSession.stemIdx = 0; window.roomSession.votes = {}; window.roomSession.myVote = null; }
  const g = GAMES.find(x => x.id === state.currentGameId) || GAMES[0];
  document.getElementById('active-game-title').textContent = g.title.toUpperCase();
  showScreen('game-screen');

  try {
  const runners = {
    kartRace: window.initKartRace, pimpampet: renderPimpampet, truthOrDare: renderTruthOrDare, vraagMaarRaak: renderVraagMaarRaak,
    verbodenWoord: renderVerbodenWoord, thirtySeconds: renderThirtySeconds, triviant: initTriviant,
    wieBenIk: renderWieBenIk, charades: () => renderPromptDeck('charades', '🎭 WIE DOE IK NA?', '#ff2a85'),
    ganzenbord: initGanzenbord, krokodil: initKrokodil, vierkant: initVierkant,
    mensErgerJeNiet: initMensErgerJeNiet, kingsen: initKingsen, bussen: initBussen,
    pesten: initPesten, rumikub: initTafelruzie,
    hogerLager: initHogerLager, weerwolven: initWeerwolven,
    mexen: initMexen, kettingreactie: renderKettingreactie, booimit: renderBooimit,
    airhockey: initAirhockey, raadjeDraai: renderRaadjeDraai, fruitNinja: renderFruitNinja,
    kopOfMunt: initKopOfMunt, galgje: renderGalgje, schaken: renderChess,
    kahoot: initQuizGame, vierOpEenRij: initVierOpEenRij, boterKaasEieren: initBoterKaasEieren,
    hister: initHister, lingo: initLingo,
    yahtzee: initYahtzee, memory: initMemory, impostor: initImpostor,
    deDealer: initDeDealer, presidential: initPresidential, picolo: initPicolo,
    stemRonde: renderStemRonde, wieVanDeTwee: renderWieVanDeTwee, snelleVinger: initSnelleVinger
  };
  if(window.UPGRADED_GAME_IDS?.includes(state.currentGameId)) window.startUpgradedGame(state.currentGameId);
  else if(GOKSPELLEN[state.currentGameId]) initGokspellen();
  else (runners[state.currentGameId] || renderPimpampet)();
  } catch (err) {
    console.error('Spel kon niet worden getekend:', err);
    const stage = document.getElementById('game-stage');
    if (stage) {
      const card = document.createElement('div');
      card.className = 'prompt-card';
      card.style.cssText = 'margin:auto;max-width:560px;text-align:center;border-color:var(--neon-pink);';
      const title = document.createElement('div');
      title.className = 'prompt-category';
      title.textContent = 'SPEL KON NIET STARTEN';
      const message = document.createElement('div');
      message.className = 'prompt-text';
      message.style.cssText = 'font-size:.9rem;overflow-wrap:anywhere;';
      message.textContent = `${err.name || 'Fout'}: ${err.message || err}`;
      card.append(title, message);
      stage.replaceChildren(card);
    }
  }
};

let gameStartPending = false;
async function startCurrentGame() {
  if (gameStartPending) return;
  gameStartPending = true;
  try { await startCurrentGameInternal(); } finally { gameStartPending = false; }
}
async function startCurrentGameInternal() {
  if(Spotlight.enabled()&&document.getElementById('setup-screen').classList.contains('active')&&document.getElementById('sp-hint').dataset.adjust==='yes'){
    openPlayersModal();return;
  }
  if (state.currentGameId === 'vraagMaarRaak' && !state.vmrSelectedCats.length) return showToast('Kies minstens één thema.');
  if(window.Festival?.has(state.currentGameId) && !Festival.check(state.currentGameId))return;
  if(state.currentGameId==='impostor' && state.players.length<3){showToast('Impostor heeft minstens 3 spelers nodig.');return;}
  if(state.currentGameId==='kahoot' && !(window.roomEngine?.connected && window.roomSession?.isHost)){
    showToast('Maak eerst een QR-kamer voor Quiz.');window.openQrModal?.();return;
  }
  if (state.currentGameId === 'kartRace' && !(window.roomEngine?.connected && window.roomSession?.isHost)) {
    showToast('📱 Maak eerst een QR-kamer en laat je vrienden joinen.');
    window.openQrModal?.();
    return;
  }
  const inRoomAsHost = Boolean(window.roomEngine?.connected && window.roomSession?.isHost);
  if (inRoomAsHost) {
    const minimum = state.currentGameId==='impostor'?3:['vierOpEenRij', 'boterKaasEieren', 'airhockey', 'schaken', 'weerwolven', 'deDealer', 'presidential', 'picolo', 'pesten', 'rumikub'].includes(state.currentGameId) ? 2 : 1;
    if (state.currentGameId === 'kartRace' && !state.players.length) { showToast('⏳ Wacht op minstens één rijder in de kamer.'); return; }
    if (state.players.length < minimum) {
      showToast(minimum === 2 ? '⏳ Wacht tot er minstens twee spelers in de kamer zitten.' : '⏳ Wacht tot er een speler in de kamer zit.');
      return;
    }
    state.turnIndex = 0;
    if (['vierOpEenRij', 'boterKaasEieren', 'airhockey'].includes(state.currentGameId)) {
      state.vsAiMode = 'pvp';
      state.airhockeyAiMode = 'pvp';
    }
    try {
      await window.Festival?.waitForLeave();
      await window.roomEngine.prepareGameStart(state.currentGameId);
    } catch (error) {
      showToast('⚠️ De kamer kon niet veilig naar een nieuw spel wisselen. Probeer opnieuw.');
      return;
    }
  }
  // Ook op 1 apparaat direct speelbaar!
  window._baseStartCurrentGame();
  if (window.roomEngine && window.roomEngine.connected && window.roomSession.isHost) {
    try { await window.roomEngine.publishGame(); }
    catch (error) {
      await window.roomEngine.prepareGameStart().catch(() => {});
      showToast('⚠️ Spelstatus kon niet worden gedeeld. Probeer opnieuw.');
    }
  }
  if (typeof enforceMyTurnOnStage === 'function') {
    enforceMyTurnOnStage();
  }
}

function renderCustomQuestionCounts() {
  const grid = document.getElementById('cat-counts-grid');
  if (!grid || typeof VMR_CATEGORIES === 'undefined') return;
  grid.innerHTML = VMR_CATEGORIES.map(category => {
    const count = Array.isArray(VMR_POOL[category.id]) ? VMR_POOL[category.id].length : 0;
    return `<div>${category.emoji} ${category.name} <strong>(${count})</strong></div>`;
  }).join('');
}

window.saveCustomQuestions = function() {
  const categoryId = document.getElementById('custom-q-cat-select')?.value;
  const textarea = document.getElementById('custom-q-textarea');
  const lines = (textarea?.value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!categoryId || !lines.length) { showToast('⚠️ Vul minimaal één vraag in!'); return; }
  if (!Array.isArray(VMR_POOL[categoryId])) VMR_POOL[categoryId] = [];
  if (!Array.isArray(state.customQuestions[categoryId])) state.customQuestions[categoryId] = [];
  const known = new Set(VMR_POOL[categoryId].map(question => question.toLocaleLowerCase()));
  let added = 0;
  lines.forEach(line => {
    const question = categoryId === 'nooitHebIkOoit' && !/^nooit heb ik ooit/i.test(line)
      ? `Nooit heb ik ooit ${line.charAt(0).toLowerCase()}${line.slice(1)}` : line;
    if (!known.has(question.toLocaleLowerCase())) {
      known.add(question.toLocaleLowerCase());
      VMR_POOL[categoryId].push(question);
      state.customQuestions[categoryId].push(question);
      added++;
    }
  });
  if (textarea) textarea.value = '';
  renderCustomQuestionCounts();
  document.getElementById('add-questions-modal')?.classList.remove('open');
  showToast(added ? `✅ ${added} vraag${added === 1 ? '' : 'en'} toegevoegd!` : 'ℹ️ Deze vragen staan al in het spel.');
};

window.openAddQuestionsModal = () => {
  renderCustomQuestionCounts();
  document.getElementById('add-questions-modal').classList.add('open');
};

function bootApp() {
  renderCarousel();
  Playfield.init();
  syncGlobalModeButtons();
  setupVmrPicker();

  document.querySelectorAll('.screen').forEach(s => { s.inert = !s.classList.contains('active'); });
  document.getElementById('ready-count').textContent = GAMES.length;
  document.getElementById('splash-screen').onclick = event => {
    if (event.target.closest('footer, #ready-join')) return;
    enterHub();
    if (event.detail === 0) document.querySelector('[data-filter=party],#on-stage .go,.feature-wrap .go,.boards button')?.focus({preventScroll:true});
  };
  document.getElementById('ready-join').onclick = () => {
    enterHub();
    window.openQrModal();
    const input = document.getElementById('join-room-code-input');
    if (!window.roomEngine.connected && input) input.focus();
  };

  document.getElementById('players-btn').addEventListener('click', openPlayersModal);
  document.getElementById('player-form').addEventListener('submit', event => {
    event.preventDefault();
    addPlayerFromInput();
  });
  document.getElementById('cancel-player-edit').addEventListener('click', () => editPlayer(null));
  document.querySelectorAll('[data-fact-mode]').forEach(button => {
    button.addEventListener('click', () => {
      if (gameStartPending || state.currentGameId !== 'weetjes300') return;
      state.weetjesMode = button.dataset.factMode;
      startCurrentGame();
    });
  });
  document.getElementById('kart-practice')?.addEventListener('click', window.practiceKartRace);
  document.getElementById('start-game-btn')?.addEventListener('click', startCurrentGame);
  document.getElementById('game-back-btn')?.addEventListener('click', () => showScreen('hub-screen'));
  document.getElementById('active-rules-btn')?.addEventListener('click', () => openRules(state.currentGameId));
  document.getElementById('close-rules-btn')?.addEventListener('click', () => document.getElementById('rules-modal').classList.remove('open'));
  document.getElementById('close-score-btn')?.addEventListener('click', () => document.getElementById('score-modal').classList.remove('open'));
  document.getElementById('close-buddies-btn')?.addEventListener('click', () => document.getElementById('buddies-modal').classList.remove('open'));
  document.getElementById('close-add-q-btn')?.addEventListener('click', () => document.getElementById('add-questions-modal').classList.remove('open'));
  function resetScores(){
    state.players.forEach(player => { player.score = 0; });
    document.getElementById('score-modal')?.classList.remove('open');
    Spotlight.refreshScore();
    showToast('Alle punten staan weer op nul.');
  }
  document.getElementById('reset-scores-btn')?.addEventListener('click', () => {
    if(window.roomEngine?.connected&&!window.roomSession.isHost)return;
    if(Spotlight.enabled())Spotlight.confirmAction('Stand wissen?','Alle spelers beginnen weer met nul punten.','Wis stand',resetScores);
    else resetScores();
  });
  const setOpponentMode = (mode) => {
    if (state.currentGameId === 'airhockey') state.airhockeyAiMode = mode;
    else if (['vierOpEenRij', 'boterKaasEieren','dammen'].includes(state.currentGameId)) state.vsAiMode = mode;
    document.getElementById('mode-punten')?.classList.toggle('selected', mode === 'ai');
    document.getElementById('mode-drank')?.classList.toggle('selected', mode === 'pvp');
    playTone(mode === 'ai' ? 620 : 740, 'triangle', 0.08);
  };
  document.getElementById('mode-punten')?.addEventListener('click', () => setOpponentMode('ai'));
  document.getElementById('mode-drank')?.addEventListener('click', () => setOpponentMode('pvp'));
  document.getElementById('raadje-fill-preset-btn')?.addEventListener('click', () => window.makeCustomRaadje?.());
  document.getElementById('score-btn')?.addEventListener('click', () => {
    document.getElementById('scoreboard-list').innerHTML = Spotlight.scoreList();
    document.getElementById('reset-scores-btn').hidden=Boolean(window.roomEngine?.connected&&!window.roomSession.isHost);
    document.getElementById('score-modal').classList.add('open');
  });
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootApp);
} else {
  bootApp();
}
