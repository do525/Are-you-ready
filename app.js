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
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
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
    gain.connect(audioCtx.destination);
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

function drawUnique(poolKey, list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  if (!state.usedItems[poolKey]) state.usedItems[poolKey] = [];
  state.usedItems[poolKey] = state.usedItems[poolKey].filter(i => typeof i === 'number' && i >= 0 && i < list.length);
  const avail = list.map((_, idx) => idx).filter(i => !state.usedItems[poolKey].includes(i));
  if (avail.length === 0) return null;
  const chosen = avail[Math.floor(Math.random() * avail.length)];
  state.usedItems[poolKey].push(chosen);
  return list[chosen];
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

function showScreen(id) {
  clearActiveTimers();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
}

window.enterHub = function() {
  playTone(620, 'triangle', 0.14);
  showScreen('hub-screen');
  requestAnimationFrame(() => window.scrollCarouselToPimpampet(true));
};

window.toggleSoundMute = function(btnEl) {
  state.soundOn = !state.soundOn;
  const target = btnEl || document.getElementById('sound-toggle-btn');
  if (target) target.textContent = state.soundOn ? '🔊' : '🔇';
  showToast(state.soundOn ? 'Geluid aan 🔊' : 'Geluid uit 🔇');
};

window.syncGlobalModeButtons = function() {
  const isDrank = state.mode === 'drank';
  const hubBtn = document.getElementById('global-mode-toggle-btn');
  const gameBtn = document.getElementById('game-mode-toggle-btn');
  if (hubBtn) {
    hubBtn.textContent = isDrank ? '🍻 Drank Modus' : '🏆 Normale Modus';
    hubBtn.style.borderColor = isDrank ? 'var(--neon-pink)' : 'var(--neon-cyan)';
    hubBtn.style.color = isDrank ? '#ff85b8' : 'var(--neon-cyan)';
  }
  if (gameBtn) {
    gameBtn.textContent = isDrank ? '🍻 Drank' : '🏆 Normaal';
    gameBtn.style.borderColor = isDrank ? 'var(--neon-pink)' : 'var(--neon-cyan)';
    gameBtn.style.color = isDrank ? '#ff85b8' : 'var(--neon-cyan)';
  }
};

window.toggleGlobalGameMode = function() {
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
};

window.closeAllGamesOverview = function() {
  document.getElementById('all-games-modal-panel')?.classList.remove('open');
};

window.scrollCarouselToPimpampet = function(instant = true) {
  const track = document.getElementById('carousel-track');
  if (!track || track.children.length < 2) return;
  track.scrollLeft = Math.max(0, track.children[1].offsetLeft - 14);
};

function renderCarousel() {
  const track = document.getElementById('carousel-track');
  const dots = document.getElementById('carousel-dots');
  if (!track) return;

  const overviewCard = `
    <div class="game-card" style="border-color:#00f5d455;--card-accent:#00f5d42b;" onclick="openAllGamesOverview()">
      <div class="game-card-top">
        <span class="card-badge" style="background:rgba(0,245,212,0.18);color:#00f5d4;">OVERZICHT • ${GAMES.length} GAMES</span>
        <button class="rules-btn" type="button" onclick="event.stopPropagation();openAllGamesOverview()">☰</button>
      </div>
      <div class="card-art"><div style="font-size:5rem;">🎮</div></div>
      <div class="card-footer">
        <div class="card-title">Alle Games</div>
        <div class="card-desc">Bekijk alle games in één overzicht!</div>
        <button class="play-card-btn" type="button" style="background:#00f5d4;">BEKIJK ALLE GAMES</button>
      </div>
    </div>`;

  const cards = GAMES.map((g, idx) => `
    <div class="game-card" style="border-color:${g.color}55;--card-accent:${g.color}2b;" onclick="openSetup('${g.id}')">
      <div class="game-card-top">
        <span class="card-badge" style="background:${g.color}22;color:${g.color};">${idx + 1}/${GAMES.length} • ${g.badge}</span>
        <button class="rules-btn" type="button" onclick="event.stopPropagation();openRules('${g.id}')">?</button>
      </div>
      <div class="card-art">${GAME_ART[g.id] || ''}</div>
      <div class="card-footer">
        <div class="card-title">${g.title}</div>
        <div class="card-desc">${g.sub}</div>
        <button class="play-card-btn" type="button" style="background:${g.color};">SPEEL ${g.title.toUpperCase()}</button>
      </div>
    </div>`).join('');

  track.innerHTML = overviewCard + cards;
  if (dots) dots.innerHTML = Array.from({ length: GAMES.length + 1 }, (_, i) => `<div class="dot ${i === 1 ? 'active' : ''}"></div>`).join('');
}

function openRules(gameId) {
  const g = GAMES.find(x => x.id === gameId) || GAMES[0];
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

  state.currentGameId = gameId;
  const g = GAMES.find(x => x.id === gameId) || GAMES[0];
  document.getElementById('setup-art').innerHTML = GAME_ART[gameId] || '';
  document.getElementById('setup-title').textContent = g.title;
  document.getElementById('setup-sub').textContent = g.sub;

  document.getElementById('vmr-categories-section').style.display = gameId === 'vraagMaarRaak' ? 'block' : 'none';
  document.getElementById('memory-count-section').style.display = gameId === 'memory' ? 'block' : 'none';
  document.getElementById('booimit-variant-section').style.display = gameId === 'booimit' ? 'block' : 'none';
  document.getElementById('verboden-diff-section').style.display = gameId === 'verbodenWoord' ? 'block' : 'none';
  document.getElementById('raadje-custom-section').style.display = gameId === 'raadjeDraai' ? 'block' : 'none';

  if (gameId === 'vraagMaarRaak') renderVmrCategorySelector();
  if (gameId === 'raadjeDraai') renderRaadjeSetup();

  renderPlayerChips();
  showScreen('setup-screen');
}

function renderVmrCategorySelector() {
  const grid = document.getElementById('vmr-cat-grid');
  if (!grid) return;
  grid.innerHTML = VMR_CATEGORIES.map(c => `
    <div class="vmr-cat-chip ${state.vmrSelectedCats.includes(c.id) ? 'active' : ''}" onclick="toggleVmrCat('${c.id}')">
      <span>${c.emoji}</span><span>${c.name}</span>
    </div>`).join('');
}
window.toggleVmrCat = (catId) => {
  const idx = state.vmrSelectedCats.indexOf(catId);
  if (idx > -1) state.vmrSelectedCats.splice(idx, 1);
  else state.vmrSelectedCats.push(catId);
  renderVmrCategorySelector();
};

function renderPlayerChips() {
  document.getElementById('player-count-badge').textContent = state.players.length;
  document.getElementById('player-chips').innerHTML = state.players.map((p, idx) => `
    <div class="player-chip">
      <span>${p.avatar}</span><span>${p.name}</span>
      ${state.players.length > 2 ? `<button class="chip-remove" type="button" onclick="removePlayer(${idx})">✕</button>` : ''}
    </div>`).join('');
}

window.removePlayer = (idx) => {
  if (state.players.length <= 2) return;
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
  const inp = document.getElementById('player-name-input');
  const val = inp.value.trim();
  if (!val) return;
  state.players.push({ name: val, avatar: state.selectedAvatar || '🦁', score: 0 });
  inp.value = '';
  renderPlayerChips();
}

window._baseStartCurrentGame = function() {
  const g = GAMES.find(x => x.id === state.currentGameId) || GAMES[0];
  document.getElementById('active-game-title').textContent = g.title.toUpperCase();
  showScreen('game-screen');

  const runners = {
    pimpampet: renderPimpampet, truthOrDare: renderTruthOrDare, vraagMaarRaak: renderVraagMaarRaak,
    verbodenWoord: renderVerbodenWoord, thirtySeconds: renderThirtySeconds, triviant: initTriviant,
    wieBenIk: renderWieBenIk, charades: () => renderPromptDeck('charades', '🎭 WIE DOE IK NA?', '#ff2a85'),
    ganzenbord: initGanzenbord, krokodil: initKrokodil, vierkant: initVierkant,
    mensErgerJeNiet: initMensErgerJeNiet, kingsen: initKingsen, bussen: initBussen,
    paardenrace: initPaardenrace, hogerLager: initHogerLager, weerwolven: initWeerwolven,
    mexen: initMexen, kettingreactie: renderKettingreactie, booimit: renderBooimit,
    airhockey: initAirhockey, raadjeDraai: renderRaadjeDraai, fruitNinja: renderFruitNinja,
    kopOfMunt: initKopOfMunt, galgje: renderGalgje, schaken: renderChess,
    kahoot: renderKahoot, vierOpEenRij: initVierOpEenRij, boterKaasEieren: initBoterKaasEieren,
    weetjes300: renderWeetjes300, hister: initHister, lingo: initLingo,
    yahtzee: initYahtzee, memory: initMemory, impostor: initImpostor,
    stemRonde: renderStemRonde, wieVanDeTwee: renderWieVanDeTwee, snelleVinger: initSnelleVinger
  };
  (runners[state.currentGameId] || renderPimpampet)();
};

function startCurrentGame() {
  // Ook op 1 apparaat direct speelbaar!
  window._baseStartCurrentGame();
  if (window.roomEngine && window.roomEngine.connected && window.roomSession.isHost) {
    window.roomEngine.publishGame();
  }
  if (typeof enforceMyTurnOnStage === 'function') {
    enforceMyTurnOnStage();
  }
}

window.openAddQuestionsModal = () => document.getElementById('add-questions-modal').classList.add('open');

function bootApp() {
  renderCarousel();
  syncGlobalModeButtons();

  const splash = document.getElementById('splash-screen');
  if (splash) {
    splash.onclick = (e) => {
      if (e.target && e.target.closest('#splash-secret-dot-btn')) return;
      enterHub();
    };
  }

  document.getElementById('add-player-btn')?.addEventListener('click', addPlayerFromInput);
  document.getElementById('player-name-input')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') addPlayerFromInput(); });
  document.getElementById('start-game-btn')?.addEventListener('click', startCurrentGame);
  document.getElementById('game-back-btn')?.addEventListener('click', () => showScreen('hub-screen'));
  document.getElementById('active-rules-btn')?.addEventListener('click', () => openRules(state.currentGameId));
  document.getElementById('close-rules-btn')?.addEventListener('click', () => document.getElementById('rules-modal').classList.remove('open'));
  document.getElementById('close-score-btn')?.addEventListener('click', () => document.getElementById('score-modal').classList.remove('open'));
  document.getElementById('close-add-q-btn')?.addEventListener('click', () => document.getElementById('add-questions-modal').classList.remove('open'));
  document.getElementById('score-btn')?.addEventListener('click', () => {
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    document.getElementById('scoreboard-list').innerHTML = sorted.map((p, i) => `
      <div style="display:flex;justify-content:space-between;padding:10px 12px;background:rgba(255,255,255,0.06);border-radius:14px;">
        <span>#${i + 1} ${p.avatar} <strong>${p.name}</strong></span>
        <span style="color:var(--neon-cyan);font-weight:900;">${p.score} pt</span>
      </div>`).join('');
    document.getElementById('score-modal').classList.add('open');
  });
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootApp);
} else {
  bootApp();
}
