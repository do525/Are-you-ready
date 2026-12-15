/* =========================
   js/room-sync.js
   QR-koppeling, Firebase Realtime Sync & Verplichte Naam + 1 Icoon bij joinen
   ========================= */
window.LIVE_SYNC_CONFIG = {
  enabled: true,
  apiKey: "AIzaSyBGvOXwzpdGw_2qkn6CCGUDjKglxoJBAfo",
  databaseURL: "https://are-you-ready-74b77-default-rtdb.europe-west1.firebasedatabase.app"
};

const QR_ONLY_GAME_IDS = ['kahoot', 'stemRonde', 'wieVanDeTwee', 'snelleVinger'];
const SIMULTANEOUS_QR_GAME_IDS = ['kahoot', 'stemRonde', 'wieVanDeTwee', 'snelleVinger'];

const KAHOOT_QUESTIONS = [
  { q: 'Welke planeet staat het dichtst bij de zon?', options: ['Venus', 'Mercurius', 'Mars', 'Aarde'], correct: 1 },
  { q: 'Hoeveel dagen heeft een schrikkeljaar?', options: ['364', '365', '366', '367'], correct: 2 },
  { q: 'Welke kleur krijg je als je blauw en geel mengt?', options: ['Paars', 'Oranje', 'Groen', 'Bruin'], correct: 2 },
  { q: 'Wat is de hoofdstad van Australië?', options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], correct: 2 },
  { q: 'Hoeveel snaren heeft een standaard gitaar?', options: ['4', '5', '6', '7'], correct: 2 },
  { q: 'Welk dier is het snelste landdier ter wereld?', options: ['Leeuw', 'Jachtluipaard', 'Gazelle', 'Paard'], correct: 1 }
];

const STEM_PROMPTS = [
  'Wie zou als eerste overleven in een horrorfilm?',
  'Wie heeft de meeste kans om een geheime crush te hebben vanavond?',
  'Wie zou het snelst een hele pizza in z’n eentje opeten?',
  'Wie is het meest dramatisch als er iets misgaat?'
];

const WIE_TWEE_PROMPTS = [
  'Wie is vaker te laat op een afspraak?',
  'Wie overleeft langer op een onbewoond eiland?',
  'Wie heeft de slechtste smaak in slechte grappen?',
  'Wie deelt sneller slokken uit aan de groep?'
];

window.liveRoom = { code: null, connected: false };

window.roomSession = {
  isHost: true,
  myPlayerName: null,
  myAvatar: '🦁',
  pendingRoomCode: null,
  joinedGuests: [],
  kahootIndex: 0,
  kahootRevealed: false,
  kahootAnswers: {},
  myKahootChoice: null,
  stemIdx: 0,
  votes: {},
  myVote: null,
  buzzWinner: null,
  buzzGo: false
};

function firebaseErrorMessage(err) {
  const message = err && err.message ? err.message : String(err || 'Onbekende fout');
  if (/permission_denied/i.test(message)) return 'Firebase weigert toegang. Controleer database.rules.json.';
  if (/operation-not-allowed|ADMIN_ONLY_OPERATION/i.test(message)) return 'Zet Firebase Authentication > Anonymous aan.';
  return message;
}

function drawRealQrToCanvas(canvas, text) {
  const box = document.getElementById('real-qr-box');
  if (!box) return;
  box.innerHTML = '';
  if (typeof window.QRCode === 'function') {
    try {
      new window.QRCode(box, {
        text: String(text),
        width: 168,
        height: 168,
        colorDark: '#09090f',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel ? window.QRCode.CorrectLevel.M : 1
      });
      return;
    } catch (e) {}
  }
  const img = document.createElement('img');
  img.alt = 'QR Code';
  img.width = 168;
  img.height = 168;
  img.src = `https://api.qrserver.com/v1/create-qr-code/?size=168x168&data=${encodeURIComponent(String(text))}`;
  box.appendChild(img);
}

window.roomEngine = {
  code: null,
  sessionRef: null,
  pollTimer: null,
  connected: false,
  authToken: null,
  dbUrl: null,
  apiKey: null,
  lastApply: '',
  clientId: 'phone_' + Math.random().toString(36).substring(2, 12),

  async authenticate() {
    this.dbUrl = window.LIVE_SYNC_CONFIG.databaseURL.replace(/\/$/, '');
    this.apiKey = window.LIVE_SYNC_CONFIG.apiKey;
    if (this.authToken) return this.authToken;
    const authResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(this.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnSecureToken: true })
      }
    );
    const authData = await authResponse.json();
    if (!authResponse.ok) {
      throw new Error(authData.error && authData.error.message
        ? firebaseErrorMessage({ message: authData.error.message })
        : 'Anonieme Firebase-aanmelding mislukt.');
    }
    this.authToken = authData.idToken;
    return this.authToken;
  },

  async connect(code, isHost) {
    await this.authenticate();
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
    this.connected = false;
    this.lastApply = '';
    this.code = code.toUpperCase();
    this.sessionRef = `${this.dbUrl}/rooms/${encodeURIComponent(this.code)}/session.json?auth=${encodeURIComponent(this.authToken)}`;
    window.roomSession.isHost = isHost;
    window.liveRoom.code = this.code;

    if (isHost) {
      await this.write({
        createdAt: Date.now(),
        hostId: this.clientId,
        players: {},
        kahootAnswers: {},
        votes: {}
      }, 'PUT');
      await this.publishPlayers();
    } else {
      await this.waitForHostSession();
    }

    this.connected = true;
    window.liveRoom.connected = true;
    await this.poll();
    this.pollTimer = setInterval(() => this.poll(), 500);
  },

  async waitForHostSession() {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const response = await fetch(this.sessionRef, { cache: 'no-store' });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || `Kamer controleren mislukt (${response.status}).`);
      }
      const session = await response.json();
      if (session && session.hostId && session.createdAt) return;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    throw new Error('Kamercode niet gevonden. Controleer de 4 tekens bij de host.');
  },

  async write(data, method = 'PATCH') {
    if (!this.sessionRef) return;
    const response = await fetch(this.sessionRef, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || `Firebase fout (${response.status}).`);
    }
  },

  async poll() {
    if (!this.sessionRef) return;
    try {
      const response = await fetch(this.sessionRef, { cache: 'no-store' });
      if (!response.ok) return;
      const session = await response.json();
      if (!session) return;
      const fingerprint = JSON.stringify(session);
      if (fingerprint === this.lastApply) return;
      this.lastApply = fingerprint;
      this.apply(session);
    } catch (err) {}
  },

  apply(session) {
    if (!session) return;
    const playersById = session.players || {};
    const remotePlayers = Object.keys(playersById).map((id) => {
      const p = playersById[id];
      return { name: p.name, avatar: p.avatar || '🦊', score: Number(p.score) || 0 };
    }).filter((p) => p.name);

    if (window.roomSession.isHost) {
      let rosterChanged = false;
      remotePlayers.forEach((p) => {
        if (!window.roomSession.joinedGuests.some(g => g.name.toLowerCase() === p.name.toLowerCase())) {
          window.roomSession.joinedGuests.push(p);
          if (typeof showToast === 'function') showToast(`📱 ${p.avatar} ${p.name} is toegevoegd!`);
        }
        if (!state.players.some(local => local.name.toLowerCase() === p.name.toLowerCase())) {
          state.players.push(p);
          rosterChanged = true;
        }
      });
      if (rosterChanged) {
        this.publishPlayers().catch(() => {});
        if (typeof renderPlayerChips === 'function') renderPlayerChips();
      }
      updateQrConnectedPlayersUI();

      if (session.kahootAnswers) {
        window.roomSession.kahootAnswers = session.kahootAnswers;
        if (state.currentGameId === 'kahoot') renderKahoot();
      }
      if (session.votes) {
        window.roomSession.votes = session.votes;
        if (state.currentGameId === 'stemRonde') renderStemRonde();
        if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
      }
      if (session.buzzWinner && !window.roomSession.buzzWinner) {
        window.roomSession.buzzWinner = session.buzzWinner;
        if (typeof playAlarmBellSound === 'function') playAlarmBellSound();
        if (state.currentGameId === 'snelleVinger') renderSnelleVinger();
      }
    } else {
      const sharedPlayers = Array.isArray(session.playersSnapshot) ? session.playersSnapshot : remotePlayers;
      if (sharedPlayers.length) state.players = sharedPlayers;

      if (typeof session.kahootIndex === 'number' && session.kahootIndex !== window.roomSession.kahootIndex) {
        window.roomSession.kahootIndex = session.kahootIndex;
        window.roomSession.myKahootChoice = null;
        window.roomSession.kahootRevealed = false;
      }
      if (typeof session.stemIdx === 'number' && session.stemIdx !== window.roomSession.stemIdx) {
        window.roomSession.stemIdx = session.stemIdx;
        window.roomSession.myVote = null;
      }
      window.roomSession.buzzGo = Boolean(session.buzzGo);
      window.roomSession.buzzWinner = session.buzzWinner || null;

      if (session.gameId) {
        const changed = state.currentGameId !== session.gameId;
        state.currentGameId = session.gameId;
        state.mode = session.mode || state.mode;
        state.turnIndex = Number.isInteger(session.turnIndex) ? session.turnIndex : 0;
        const gameScreen = document.getElementById('game-screen');
        if (changed || (gameScreen && !gameScreen.classList.contains('active'))) {
          if (typeof window._baseStartCurrentGame === 'function') window._baseStartCurrentGame();
        } else if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) {
          if (state.currentGameId === 'kahoot') renderKahoot();
          if (state.currentGameId === 'stemRonde') renderStemRonde();
          if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
          if (state.currentGameId === 'snelleVinger') renderSnelleVinger();
        }
        enforceMyTurnOnStage();
      }
    }
  },

  async join(name, avatar) {
    if (!this.sessionRef) throw new Error('Niet verbonden met een kamer.');
    await this.write({
      players: {
        [this.clientId]: {
          name: name.trim(),
          avatar: avatar || '🦁',
          score: 0,
          joinedAt: Date.now()
        }
      }
    });
    this.connected = true;
    window.liveRoom.connected = true;
  },

  async publishGame() {
    if (!window.roomSession.isHost || !this.sessionRef) return;
    await this.publishPlayers();
    await this.write({
      gameId: state.currentGameId,
      mode: state.mode,
      turnIndex: state.turnIndex,
      kahootIndex: window.roomSession.kahootIndex,
      kahootAnswers: {},
      stemIdx: window.roomSession.stemIdx,
      votes: {},
      buzzGo: window.roomSession.buzzGo,
      buzzWinner: window.roomSession.buzzWinner,
      startedAt: Date.now()
    });
  },

  async publishTurn() {
    if (!window.roomSession.isHost || !this.sessionRef) return;
    await this.write({ turnIndex: state.turnIndex });
  },

  async publishPlayers() {
    if (!window.roomSession.isHost || !this.sessionRef) return;
    const playersSnapshot = state.players.map((player) => ({
      name: player.name,
      avatar: player.avatar || '🦁',
      score: Number(player.score) || 0
    }));
    await this.write({ playersSnapshot });
  }
};

window.openQrModal = function() {
  if (window.liveRoom.code && !window.roomSession.isHost) {
    showToast(`📱 Je bent gekoppeld als ${window.roomSession.myAvatar} ${window.roomSession.myPlayerName}`);
    return;
  }
  const modal = document.getElementById('qr-modal');
  const code = window.liveRoom.code || Math.random().toString(36).substring(2, 6).toUpperCase();
  window.liveRoom.code = code;
  window.roomSession.isHost = true;

  const baseUrl = (window.location.href && window.location.href.startsWith('http'))
    ? window.location.href.split('#')[0].split('?')[0]
    : 'https://do525.github.io/Are-you-ready/';
  const joinUrl = `${baseUrl}?r=${code}`;

  const canvas = document.getElementById('dynamic-qr-canvas');
  const urlEl = document.getElementById('qr-join-url');
  const statusEl = document.getElementById('qr-connection-status');

  drawRealQrToCanvas(canvas, joinUrl);
  if (urlEl) urlEl.textContent = `Kamercode: ${code}`;
  if (statusEl) statusEl.textContent = '⏳ Kamer wordt verbonden...';

  if (modal) {
    modal.style.display = 'flex';
    modal.classList.add('open');
  }

  window.roomEngine.connect(code, true)
    .then(() => {
      if (statusEl) statusEl.textContent = `✅ Kamer ${code} is live! Scan de QR-code of vul de code in.`;
      updateQrConnectedPlayersUI();
    })
    .catch((err) => {
      if (statusEl) statusEl.textContent = `⚠️ ${firebaseErrorMessage(err)}`;
    });
};

window.closeQrModal = function() {
  const modal = document.getElementById('qr-modal');
  if (modal) {
    modal.classList.remove('open');
    modal.style.display = 'none';
  }
};

function updateQrConnectedPlayersUI() {
  const listEl = document.getElementById('qr-connected-players-list');
  if (!listEl) return;
  if (!window.roomSession.joinedGuests.length) {
    listEl.innerHTML = 'Nog geen extra telefoons gekoppeld.';
    return;
  }
  listEl.innerHTML = window.roomSession.joinedGuests
    .map(g => `<span class="player-chip" style="margin:2px;">${g.avatar} ${g.name}</span>`)
    .join('');
}

window.openGuestJoinProfileModal = function(roomCode) {
  window.roomSession.pendingRoomCode = roomCode.toUpperCase();
  window.roomSession.myAvatar = window.roomSession.myAvatar || AVATARS[0];

  const roomLabel = document.getElementById('guest-join-room-label');
  if (roomLabel) roomLabel.textContent = window.roomSession.pendingRoomCode;

  const selLabel = document.getElementById('guest-join-selected-avatar');
  if (selLabel) selLabel.textContent = window.roomSession.myAvatar;

  const grid = document.getElementById('guest-join-avatar-grid');
  if (grid) {
    grid.innerHTML = AVATARS.map(av => {
      const active = window.roomSession.myAvatar === av;
      return `<button type="button" onclick="selectGuestJoinAvatar('${av}')" style="height:42px;border-radius:11px;border:1.5px solid ${active ? 'var(--neon-yellow)' : 'rgba(255,255,255,0.14)'};background:${active ? 'rgba(254,228,64,0.22)' : 'rgba(255,255,255,0.05)'};font-size:1.3rem;cursor:pointer;">${av}</button>`;
    }).join('');
  }

  closeQrModal();
  const modal = document.getElementById('guest-join-profile-modal');
  if (modal) {
    modal.style.display = 'flex';
    modal.classList.add('open');
  }
  const inp = document.getElementById('guest-join-name-input');
  if (inp) setTimeout(() => inp.focus(), 60);
};

window.selectGuestJoinAvatar = function(av) {
  window.roomSession.myAvatar = av;
  if (typeof playTone === 'function') playTone(640, 'sine', 0.06);
  openGuestJoinProfileModal(window.roomSession.pendingRoomCode);
};

window.confirmGuestJoinProfile = async function() {
  const code = window.roomSession.pendingRoomCode;
  const nameInp = document.getElementById('guest-join-name-input');
  const name = (nameInp ? nameInp.value : '').trim();
  const avatar = window.roomSession.myAvatar;

  if (!code || !/^[A-Z0-9]{4}$/.test(code)) { showToast('⚠️ Ongeldige kamercode.'); return; }
  if (!name) { showToast('⚠️ Vul eerst jouw naam in!'); if (nameInp) nameInp.focus(); return; }
  if (!avatar) { showToast('⚠️ Kies eerst 1 icoon!'); return; }

  const btn = document.getElementById('confirm-guest-join-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Verbinden... ⏳'; }

  try {
    await window.roomEngine.connect(code, false);
    await window.roomEngine.join(name, avatar);
    window.roomSession.myPlayerName = name;
    window.roomSession.myAvatar = avatar;

    const modal = document.getElementById('guest-join-profile-modal');
    if (modal) { modal.classList.remove('open'); modal.style.display = 'none'; }
    if (typeof enterHub === 'function') enterHub();
    applyGuestHubLock();
    enforceMyTurnOnStage();
    showToast(`✅ Welkom ${avatar} ${name}! Je zit in kamer ${code}.`);
  } catch (err) {
    window.liveRoom.code = null;
    window.liveRoom.connected = false;
    showToast(`⚠️ ${firebaseErrorMessage(err)}`);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Deelnemen aan Kamer 🚀'; }
  }
};

window.joinRoomByCode = function() {
  const code = (document.getElementById('join-room-code-input')?.value || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(code)) {
    showToast('⚠️ Vul een geldige 4-letterige kamercode in.');
    return;
  }
  openGuestJoinProfileModal(code);
};

function applyGuestHubLock() {
  if (window.roomSession.isHost) return;
  const hubWrapper = document.querySelector('#hub-screen .carousel-wrapper');
  if (hubWrapper && !document.getElementById('guest-waiting-banner')) {
    const banner = document.createElement('div');
    banner.id = 'guest-waiting-banner';
    banner.style.cssText = 'background:rgba(0,245,212,0.14);border:1.5px solid var(--neon-cyan);border-radius:16px;padding:10px 14px;margin:0 14px 8px;text-align:center;font-size:0.82rem;font-weight:800;color:#fff;';
    banner.innerHTML = `📱 Gekoppeld als <span style="color:var(--neon-yellow);">${window.roomSession.myAvatar} ${window.roomSession.myPlayerName}</span> • De spelleider kiest de game!`;
    hubWrapper.prepend(banner);
  }
}

function enforceMyTurnOnStage() {
  const stage = document.getElementById('game-stage');
  if (!stage) return;
  const oldBanner = document.getElementById('my-turn-lock-banner');
  if (oldBanner) oldBanner.remove();
  stage.dataset.turnLocked = 'false';

  if (!window.liveRoom.code || window.roomSession.isHost) return;
  if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) return;

  const activeP = typeof currentPlayer === 'function' ? currentPlayer() : null;
  const isMyTurn = activeP && window.roomSession.myPlayerName &&
    activeP.name.toLowerCase() === window.roomSession.myPlayerName.toLowerCase();
  stage.dataset.turnLocked = String(!isMyTurn);

  if (!isMyTurn) {
    const banner = document.createElement('div');
    banner.id = 'my-turn-lock-banner';
    banner.className = 'turn-lock-banner';
    banner.innerHTML = `⏳ Even wachten: <strong>${activeP ? activeP.avatar + ' ' + activeP.name : 'de ander'}</strong> is aan de beurt!`;
    stage.prepend(banner);
  }
}

function renderKahoot() {
  const stage = document.getElementById('game-stage');
  const qIdx = window.roomSession.kahootIndex % KAHOOT_QUESTIONS.length;
  const item = KAHOOT_QUESTIONS[qIdx];
  const isPhoneController = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  const shapes = [
    { icon: '▲', color: '#e11d48', label: 'Rood' },
    { icon: '◆', color: '#2563eb', label: 'Blauw' },
    { icon: '●', color: '#eab308', label: 'Geel' },
    { icon: '■', color: '#16a34a', label: 'Groen' }
  ];

  if (isPhoneController) {
    const chosen = window.roomSession.myKahootChoice;
    stage.innerHTML = `
      <div class="turn-pill">
        <span>${window.roomSession.myAvatar}</span>
        <span>Jij: <strong style="color:var(--neon-yellow);">${window.roomSession.myPlayerName}</strong></span>
        <span class="mode-tag punten">VRAAG ${qIdx + 1}/${KAHOOT_QUESTIONS.length}</span>
      </div>
      <div class="kahoot-pad-grid">
        ${shapes.map((s, idx) => `
          <button type="button" class="kahoot-pad-btn ${chosen === idx ? 'selected' : ''}"
            style="background:${s.color};${chosen !== null && chosen !== idx ? 'opacity:0.45;' : ''}"
            onclick="submitKahootPadChoice(${idx})">
            <span style="font-size:2.6rem;line-height:1;">${s.icon}</span>
            <span style="font-size:0.9rem;">${chosen === idx ? 'GEKOZEN ✓' : s.label}</span>
          </button>
        `).join('')}
      </div>
      <div class="vk-status-bar">${chosen !== null ? 'Antwoord verstuurd!' : 'Tik op jouw antwoordkleur!'}</div>
    `;
    return;
  }

  const ansEntries = Object.entries(window.roomSession.kahootAnswers || {});
  stage.innerHTML = `
    <div class="turn-pill">
      <span>🎯</span>
      <span>Kahoot Vraag <strong>${qIdx + 1}/${KAHOOT_QUESTIONS.length}</strong></span>
      <span class="mode-tag punten">${ansEntries.length} antwoorden</span>
    </div>
    <div class="prompt-card" style="padding:16px;">
      <div class="prompt-category">LIVE KAHOOT QUIZ</div>
      <div class="prompt-text" style="font-size:1.3rem;margin-bottom:14px;">${item.q}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;">
        ${item.options.map((opt, idx) => {
          const isRight = window.roomSession.kahootRevealed && idx === item.correct;
          const dimWrong = window.roomSession.kahootRevealed && idx !== item.correct;
          return `<div style="background:${shapes[idx].color};opacity:${dimWrong ? '0.35' : '1'};border:${isRight ? '3px solid #fff' : 'none'};border-radius:14px;padding:11px 10px;color:#fff;font-family:'Fredoka',sans-serif;font-size:0.95rem;display:flex;align-items:center;gap:8px;">
            <span style="font-size:1.25rem;">${shapes[idx].icon}</span><span>${opt} ${isRight ? '✅' : ''}</span>
          </div>`;
        }).join('')}
      </div>
      ${ansEntries.length ? `<div style="margin-top:10px;font-size:0.78rem;color:#00f5d4;font-weight:800;">Binnen: ${ansEntries.map(([pName, cIdx]) => `${pName} (${shapes[cIdx]?.icon || '?'})`).join(' • ')}</div>` : ''}
    </div>
    <div class="btn-row">
      <button type="button" class="sub-btn" onclick="revealKahootAnswer()">👀 Toon Antwoord</button>
      <button type="button" class="primary-btn cyan" onclick="nextKahootQuestion()">Volgende Vraag →</button>
    </div>
  `;
}

window.submitKahootPadChoice = function(choiceIdx) {
  if (window.roomSession.myKahootChoice !== null) return;
  window.roomSession.myKahootChoice = choiceIdx;
  if (typeof playTone === 'function') playTone(720, 'triangle', 0.1);
  renderKahoot();
  const safeKey = (window.roomSession.myPlayerName || 'Speler').replace(/[.#$\[\]]/g, '_');
  window.roomEngine.write({ kahootAnswers: { [safeKey]: choiceIdx } }).catch(() => {});
};

window.revealKahootAnswer = function() {
  window.roomSession.kahootRevealed = true;
  const qIdx = window.roomSession.kahootIndex % KAHOOT_QUESTIONS.length;
  const item = KAHOOT_QUESTIONS[qIdx];
  Object.entries(window.roomSession.kahootAnswers || {}).forEach(([pName, cIdx]) => {
    if (cIdx === item.correct) {
      const p = state.players.find(pl => pl.name.toLowerCase() === pName.toLowerCase());
      if (p) p.score += 1;
    }
  });
  if (typeof playAlarmBellSound === 'function') playAlarmBellSound();
  renderKahoot();
};

window.nextKahootQuestion = function() {
  window.roomSession.kahootIndex += 1;
  window.roomSession.kahootRevealed = false;
  window.roomSession.kahootAnswers = {};
  window.roomSession.myKahootChoice = null;
  renderKahoot();
  window.roomEngine.publishGame();
};

function renderStemRonde() {
  const stage = document.getElementById('game-stage');
  const prompt = STEM_PROMPTS[window.roomSession.stemIdx % STEM_PROMPTS.length];
  const isPhone = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  const candidates = state.players || [];

  if (isPhone) {
    stage.innerHTML = `
      <div class="turn-pill">
        <span>${window.roomSession.myAvatar}</span>
        <span>Jij: <strong style="color:var(--neon-yellow);">${window.roomSession.myPlayerName}</strong></span>
      </div>
      <div class="prompt-card" style="padding:14px;">
        <div class="prompt-category">STEM OP JOUW TELEFOON</div>
        <div class="prompt-text" style="font-size:1.15rem;margin-bottom:12px;">${prompt}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;">
          ${candidates.map(c => {
            const picked = window.roomSession.myVote === c.name;
            return `<button type="button" class="sub-btn" style="border-color:${picked ? '#00f5d4' : 'rgba(255,255,255,0.2)'};" onclick="sendRoomVote('${c.name.replace(/'/g, "\\'")}')">${c.avatar} ${c.name} ${picked ? '✓' : ''}</button>`;
          }).join('')}
        </div>
      </div>
    `;
    return;
  }

  const tally = {};
  Object.values(window.roomSession.votes || {}).forEach(target => { tally[target] = (tally[target] || 0) + 1; });
  stage.innerHTML = `
    <div class="turn-pill"><span>🗳️</span><span>Live Stemronde • <strong>${Object.keys(window.roomSession.votes || {}).length}</strong> stemmen</span></div>
    <div class="prompt-card" style="padding:14px;">
      <div class="prompt-text" style="font-size:1.22rem;margin-bottom:12px;">${prompt}</div>
      <div style="display:flex;flex-direction:column;gap:7px;width:100%;">
        ${candidates.map(c => `<div style="display:flex;justify-content:space-between;background:rgba(255,255,255,0.06);border-radius:12px;padding:8px 12px;font-weight:800;">
          <span>${c.avatar} ${c.name}</span><span style="color:#00f5d4;">${tally[c.name] || 0} stem(men)</span>
        </div>`).join('')}
      </div>
    </div>
    <button type="button" class="primary-btn cyan" onclick="nextStemRound()">Volgende Stelling →</button>
  `;
}

function renderWieVanDeTwee() {
  const stage = document.getElementById('game-stage');
  const prompt = WIE_TWEE_PROMPTS[window.roomSession.stemIdx % WIE_TWEE_PROMPTS.length];
  const a = state.players[window.roomSession.stemIdx % state.players.length];
  const b = state.players[(window.roomSession.stemIdx + 1) % state.players.length];
  const isPhone = Boolean(window.liveRoom.code && !window.roomSession.isHost);

  if (isPhone) {
    stage.innerHTML = `
      <div class="kahoot-pad-grid">
        <button type="button" class="kahoot-pad-btn" style="background:#0284c7;" onclick="sendRoomVote('${a.name.replace(/'/g, "\\'")}')">
          <span style="font-size:2.4rem;">${a.avatar}</span><span>${a.name}</span>
        </button>
        <button type="button" class="kahoot-pad-btn" style="background:#db2777;" onclick="sendRoomVote('${b.name.replace(/'/g, "\\'")}')">
          <span style="font-size:2.4rem;">${b.avatar}</span><span>${b.name}</span>
        </button>
      </div>
    `;
    return;
  }

  let countA = 0, countB = 0;
  Object.values(window.roomSession.votes || {}).forEach(v => { if (v === a.name) countA++; if (v === b.name) countB++; });
  stage.innerHTML = `
    <div class="prompt-card" style="padding:14px;">
      <div class="prompt-text" style="font-size:1.2rem;margin-bottom:14px;">${prompt}</div>
      <div class="btn-row">
        <div style="background:rgba(2,132,199,0.22);border:2px solid #38bdf8;border-radius:16px;padding:12px;">
          <div style="font-size:2rem;">${a.avatar}</div><div>${a.name}</div><div style="font-size:1.3rem;font-weight:900;color:#38bdf8;">${countA}</div>
        </div>
        <div style="background:rgba(219,39,119,0.22);border:2px solid #ff2a85;border-radius:16px;padding:12px;">
          <div style="font-size:2rem;">${b.avatar}</div><div>${b.name}</div><div style="font-size:1.3rem;font-weight:900;color:#ff85b8;">${countB}</div>
        </div>
      </div>
    </div>
    <button type="button" class="primary-btn cyan" onclick="nextStemRound()">Volgend Duo →</button>
  `;
}

window.sendRoomVote = function(choice) {
  window.roomSession.myVote = choice;
  if (typeof playTone === 'function') playTone(680, 'triangle', 0.09);
  if (state.currentGameId === 'stemRonde') renderStemRonde();
  if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
  const safeKey = (window.roomSession.myPlayerName || 'Speler').replace(/[.#$\[\]]/g, '_');
  window.roomEngine.write({ votes: { [safeKey]: choice } }).catch(() => {});
};

window.nextStemRound = function() {
  window.roomSession.stemIdx += 1;
  window.roomSession.votes = {};
  window.roomSession.myVote = null;
  if (state.currentGameId === 'stemRonde') renderStemRonde();
  if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
  window.roomEngine.publishGame();
};

function initSnelleVinger() {
  window.roomSession.buzzWinner = null;
  window.roomSession.buzzGo = false;
  renderSnelleVinger();
  if (window.roomSession.isHost && window.liveRoom.code) {
    window.roomEngine.write({ buzzGo: false, buzzWinner: null });
    setTimeout(() => {
      if (state.currentGameId === 'snelleVinger') {
        window.roomSession.buzzGo = true;
        if (typeof playAlarmBellSound === 'function') playAlarmBellSound();
        renderSnelleVinger();
        window.roomEngine.write({ buzzGo: true });
      }
    }, 1500 + Math.floor(Math.random() * 2000));
  }
}

function renderSnelleVinger() {
  const stage = document.getElementById('game-stage');
  const isPhone = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  if (isPhone) {
    stage.innerHTML = `
      <button type="button" class="kahoot-pad-btn" style="width:100%;flex:1;background:${window.roomSession.buzzWinner ? '#334155' : (window.roomSession.buzzGo ? '#00e676' : '#e11d48')};color:${window.roomSession.buzzGo && !window.roomSession.buzzWinner ? '#09090f' : '#fff'};" onclick="pressPhoneBuzzer()">
        <span style="font-size:3rem;">${window.roomSession.buzzWinner ? '🏁' : (window.roomSession.buzzGo ? '⚡' : '⏳')}</span>
        <span>${window.roomSession.buzzWinner ? `Gewonnen door ${window.roomSession.buzzWinner}!` : (window.roomSession.buzzGo ? 'DRUK NU!' : 'WACHT OP GO...')}</span>
      </button>
    `;
    return;
  }
  stage.innerHTML = `
    <div class="prompt-card">
      <div class="prompt-text">${window.roomSession.buzzWinner ? `🏆 ${window.roomSession.buzzWinner} was als eerste!` : (window.roomSession.buzzGo ? '🟢 DRUK NU OP JE TELEFOON!' : '🔴 Nog even wachten...')}</div>
    </div>
    <button type="button" class="primary-btn cyan" onclick="initSnelleVinger()">Nieuwe Ronde ⚡</button>
  `;
}

window.pressPhoneBuzzer = function() {
  if (!window.roomSession.buzzGo || window.roomSession.buzzWinner) return;
  const me = window.roomSession.myPlayerName || 'Speler';
  window.roomSession.buzzWinner = me;
  if (typeof playAlarmBellSound === 'function') playAlarmBellSound();
  renderSnelleVinger();
  window.roomEngine.write({ buzzWinner: me }).catch(() => {});
};

window.addEventListener('DOMContentLoaded', () => {
  try {
    const params = new URLSearchParams(window.location.search || '');
    const code = (params.get('r') || '').trim().toUpperCase();
    if (/^[A-Z0-9]{4}$/.test(code)) {
      window.roomSession.isHost = false;
      openGuestJoinProfileModal(code);
    }
  } catch (e) {}
});
