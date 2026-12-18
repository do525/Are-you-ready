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
const SIMULTANEOUS_QR_GAME_IDS = ['kartRace', 'kahoot', 'stemRonde', 'wieVanDeTwee', 'snelleVinger'];
const PRIVATE_ROOM_GAME_IDS = ['deDealer', 'presidential', 'picolo'];

const KAHOOT_QUESTIONS = [{"q":"Welke planeet staat het dichtst bij de zon?","options":["Venus","Mercurius","Mars","Aarde"],"correct":1},{"q":"Hoeveel dagen heeft een schrikkeljaar?","options":["364","365","366","367"],"correct":2},{"q":"Welke kleur krijg je als je blauw en geel mengt?","options":["Paars","Oranje","Groen","Bruin"],"correct":2},{"q":"Wat is de hoofdstad van Australië?","options":["Sydney","Melbourne","Canberra","Perth"],"correct":2},{"q":"Hoeveel snaren heeft een standaard gitaar?","options":["4","5","6","7"],"correct":2},{"q":"Welk dier is het snelste landdier ter wereld?","options":["Leeuw","Jachtluipaard","Gazelle","Paard"],"correct":1},{"q":"Uit welk land komt sushi oorspronkelijk?","options":["China","Zuid-Korea","Japan","Thailand"],"correct":2},{"q":"Hoeveel minuten zitten er in 3,5 uur?","options":["180","195","210","225"],"correct":2},{"q":"Welke bekende schilder sneed een stuk van zijn oor af?","options":["Rembrandt","Vincent van Gogh","Pablo Picasso","Claude Monet"],"correct":1},{"q":"Wat is het chemische symbool voor goud?","options":["Go","Gd","Au","Ag"],"correct":2},{"q":"Welk werelddeel is het grootst qua oppervlakte?","options":["Afrika","Noord-Amerika","Azië","Europa"],"correct":2},{"q":"Hoeveel kleuren heeft een regenboog traditioneel?","options":["5","6","7","8"],"correct":2}];

const STEM_PROMPTS = ["Wie zou als eerste overleven in een horrorfilm?","Wie heeft de meeste kans om een geheime crush te hebben vanavond?","Wie zou het snelst een hele pizza in z’n eentje opeten?","Wie is het meest dramatisch als er iets misgaat?","Wie zou het eerst een spontane vakantie boeken zonder plan?","Wie heeft de beste pokerface tijdens een spelletje?"];

const WIE_TWEE_PROMPTS = ["Wie is vaker te laat op een afspraak?","Wie overleeft langer op een onbewoond eiland?","Wie heeft de slechtste smaak in slechte grappen?","Wie deelt sneller slokken uit aan de groep?","Wie wint sneller een potje Mario Kart / partygame?"];

window.liveRoom = { code: null, connected: false };

window.roomSession = {
  isHost: true,
  hostName: null,
  hostParticipates: true,
  myPlayerName: null,
  myParticipates: true,
  myAvatar: '🦁',
  pendingRoomCode: null,
  localPlayersSnapshot: null,
  joinedGuests: [],
  joinedSpectators: [],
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

async function roomFetch(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error('Verbinding duurde te lang. Controleer internet en probeer opnieuw.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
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
  const link = document.createElement('a');
  link.href = String(text);
  link.textContent = 'Open de uitnodigingslink';
  link.style.cssText = 'display:block;padding:18px;color:#00f5d4;text-decoration:underline;';
  box.appendChild(link);
}

window.roomEngine = {
  code: null,
  sessionRef: null,
  pollTimer: null,
  connected: false,
  authToken: null,
  authUid: null,
  refreshToken: null,
  tokenExpiresAt: 0,
  dbUrl: null,
  apiKey: null,
  lastApply: '',
  lastApplyParts: [],
  lastHostStageHtml: '',
  lastRemoteStageHtml: '',
  lastRoomActionTs: {},
  lastRoomCanvasSyncAt: 0,
  stageSyncTimer: null,
  roomBaseRef: null,
  turnNumber: 0,
  gameEpoch: 0,
  raceOpen: false,
  processingAction: false,
  buzzStartTimer: null,
  pendingActionVersion: null,
  pendingActionTimer: null,
  lastPrivateApplyKey: '',
  connecting: false,
  polling: false,
  consecutivePollErrors: 0,
  lastConnectionNoticeAt: 0,
  clientId: 'phone_' + Math.random().toString(36).substring(2, 12),

  startRoomStageSync() {
    if (this.stageSyncTimer) clearInterval(this.stageSyncTimer);
    this.lastHostStageHtml = '';
      this.stageSyncTimer = setInterval(() => {
      if (!this.connected || !window.roomSession.isHost || this.stageSyncPaused || this.stageSyncPromise || document.hidden) return;
      const screen = document.getElementById('game-screen');
      const stage = document.getElementById('game-stage');
      if (!screen?.classList.contains('active') || !stage) return;
      if (['kartRace', 'krokodil'].includes(state.currentGameId)) return;
      const hasCanvas = Boolean(stage.querySelector('canvas'));
      if (hasCanvas && Date.now() - this.lastRoomCanvasSyncAt < 900) return;
      const html = roomStageSnapshot();
      if (html === this.lastHostStageHtml) return;
      const epoch = this.gameEpoch;
      if (hasCanvas) this.lastRoomCanvasSyncAt = Date.now();
      this.stageSyncPromise = this.write({ stageHtml: html }).then(() => {
        if (epoch === this.gameEpoch) this.lastHostStageHtml = html;
      }).catch(() => {}).finally(() => { this.stageSyncPromise = null; });
    }, 400);
  },

  applyGuestActions(session) {
    const stage = document.getElementById('game-stage');
    if (!stage || !window.roomSession.isHost || !session.actions) return;
    Object.entries(session.actions).forEach(([clientId, action]) => {
      const ts = Number(action?.ts) || 0;
      if (!ts || ts <= (this.lastRoomActionTs[clientId] || 0)) return;
      this.lastRoomActionTs[clientId] = ts;
      if (String(action.playerId || '') !== clientId || Number(action.turnNumber) !== Number(session.turnNumber) || String(session.turnUid || '') !== clientId || this.processingAction) {
        if (Number(action.turnNumber) <= Number(session.turnNumber)) this.removeGuestAction(clientId);
        return;
      }
      this.processingAction = true;
      try {
      const removal = this.removeGuestAction(clientId);
      const joinedPlayer = session.players?.[clientId];
      if (!joinedPlayer || String(joinedPlayer.name || '').toLowerCase() !== String(action.name || '').toLowerCase()) { this.processingAction = false; return; }
      if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) { this.processingAction = false; return; }
      const active = typeof currentPlayer === 'function' ? currentPlayer() : null;
      if (!active || String(active.name).toLowerCase() !== String(action.name || '').toLowerCase()) { this.processingAction = false; return; }
      // Acknowledge each accepted action, including actions within the same turn.
      const receipt = { uid: clientId, ts, epoch: this.gameEpoch };
      const receiptCode = this.code;
      Promise.resolve(removal).then(() => {
        if (!this.connected || this.code !== receiptCode || this.gameEpoch !== receipt.epoch) return;
        return this.write({ actionReceipt: receipt, stageHtml: state.currentGameId === 'krokodil' ? null : roomStageSnapshot() });
      }).catch(() => {});
      if (action.type === 'fish' && state.currentGameId === 'krokodil') {
        window.pressFishTooth?.(Number(action.index));
        this.processingAction = false;
        return;
      }
      if (action.type === 'boardNotice') {
        window.applyRoomBoardNoticeAction?.(action.noticeId, action.revision, Number(action.buttonIndex));
        this.processingAction = false;
        return;
      }
      if (action.type === 'privateGame') {
        if (!PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId) || typeof window.handlePrivateRoomGameAction !== 'function') { this.processingAction = false; return; }
        window.handlePrivateRoomGameAction(action.payload);
        this.processingAction = false;
        return;
      }
      if (action.type === 'pesten') {
        if (state.currentGameId === 'pesten' && action.action === 'play') window.pestenPlay?.(Number(action.index));
        else if (state.currentGameId === 'pesten' && action.action === 'draw') window.pestenDraw?.();
        this.processingAction = false;
        return;
      }
      if (action.type === 'tafelruzie') {
        if (state.currentGameId === 'rumikub' && action.action === 'play') window.tafelruzieRoomPlay?.(action.tileIds || []);
        this.processingAction = false;
        return;
      }
      let target = stage;
      for (const index of action.path || []) {
        target = roomStageChildAt(target, index);
        if (!target) { this.processingAction = false; return; }
      }
      if (target === stage || !stage.contains(target) || target.closest('[data-room-host-only="true"]')) { this.processingAction = false; return; }
      if (action.type === 'gesture') {
        const rect = target.getBoundingClientRect();
        const points = Array.isArray(action.points) ? action.points : [];
        const emitPointer = (type, point) => {
          const clientX = rect.left + Math.max(0, Math.min(1, Number(point.x) || 0)) * rect.width;
          const clientY = rect.top + Math.max(0, Math.min(1, Number(point.y) || 0)) * rect.height;
          const init = { bubbles: true, cancelable: true, clientX, clientY, buttons: type === 'pointerup' ? 0 : 1, pointerId: 1, pointerType: 'touch' };
          if (typeof PointerEvent === 'function') target.dispatchEvent(new PointerEvent(type, init));
          if (type === 'pointermove') target.dispatchEvent(new MouseEvent('mousemove', init));
        };
        if (points.length) {
          emitPointer('pointerdown', points[0]);
          points.slice(1, -1).forEach(point => { emitPointer('pointermove', point); });
          emitPointer('pointerup', points[points.length - 1]);
          const first = points[0], last = points[points.length - 1];
          if (Math.hypot(last.x - first.x, last.y - first.y) < 0.02) target.click();
        }
      } else target.click();
      this.processingAction = false;
      } catch (error) { console.error('Kameractie mislukt', error); }
      finally { this.processingAction = false; }
    });
  },

  async authenticate(force = false) {
    if (force) this.tokenExpiresAt = 0;
    if (this.authPromise) return this.authPromise;
    this.authPromise = this.authenticateInternal();
    try {
      const token = await this.authPromise;
      if (this.roomBaseRef && this.sessionRef) this.sessionRef = `${this.roomBaseRef}/session.json?auth=${encodeURIComponent(token)}`;
      return token;
    } finally { this.authPromise = null; }
  },

  async authenticateInternal() {
    this.dbUrl = window.LIVE_SYNC_CONFIG.databaseURL.replace(/\/$/, '');
    this.apiKey = window.LIVE_SYNC_CONFIG.apiKey;
    if (!this.authUid || !this.refreshToken) {
      try {
        const stored = JSON.parse(localStorage.getItem('areYouReadyRoomAuth') || 'null');
        if (stored?.localId && stored?.refreshToken) {
          this.authUid = stored.localId;
          this.refreshToken = stored.refreshToken;
          this.authToken = stored.idToken || null;
          this.tokenExpiresAt = Number(stored.tokenExpiresAt) || 0;
        }
      } catch (error) {}
    }
    if (this.authToken && this.tokenExpiresAt > Date.now() + 60000) return this.authToken;
    let authData = null;
    if (this.refreshToken) {
      const refreshResponse = await roomFetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(this.apiKey)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(this.refreshToken)}`
      }, 12000);
      authData = await refreshResponse.json();
      if (!refreshResponse.ok) {
        const reason = String(authData?.error?.message || '');
        if (!/INVALID_REFRESH_TOKEN|TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_GRANT/i.test(reason)) throw new Error('Aanmelding tijdelijk niet beschikbaar. Probeer opnieuw.');
        this.authUid = null; this.authToken = null; this.refreshToken = null; this.tokenExpiresAt = 0;
      } else {
        authData.localId = authData.user_id;
        authData.idToken = authData.id_token;
        authData.refreshToken = authData.refresh_token;
      }
    }
    if (!authData || !authData.idToken) {
      const authResponse = await roomFetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(this.apiKey)}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) }, 12000
      );
      authData = await authResponse.json();
      if (!authResponse.ok) {
        throw new Error(authData.error && authData.error.message
          ? firebaseErrorMessage({ message: authData.error.message })
          : 'Anonieme Firebase-aanmelding mislukt.');
      }
    }
    this.authUid = authData.localId;
    this.authToken = authData.idToken;
    this.refreshToken = authData.refreshToken;
    this.tokenExpiresAt = Date.now() + (Number(authData.expiresIn) || 3600) * 1000;
    this.clientId = this.authUid;
    try { localStorage.setItem('areYouReadyRoomAuth', JSON.stringify({ localId: this.authUid, idToken: this.authToken, refreshToken: this.refreshToken, tokenExpiresAt: this.tokenExpiresAt })); } catch (error) {}
    return this.authToken;
  },

  async connect(code, isHost) {
    await this.authenticate();
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
    this.connected = false;
    this.lastApply = '';
    this.lastApplyParts = [];
    this.missingSessionReads = 0;
    this.firstMissingSessionAt = 0;
    this.lastRemoteStageHtml = '';
    this.code = code.toUpperCase();
    this.roomBaseRef = `${this.dbUrl}/rooms/${encodeURIComponent(this.code)}`;
    this.sessionRef = `${this.dbUrl}/rooms/${encodeURIComponent(this.code)}/session.json?auth=${encodeURIComponent(this.authToken)}`;
    this.turnNumber = 0;
    this.gameEpoch = 0;
    this.raceOpen = false;
    this.pendingActionVersion = null;
    window.roomSession.authUid = this.authUid;
    window.roomSession.isHost = isHost;
    window.liveRoom.code = this.code;

    if (isHost) {
      state.players.forEach(player => { if (String(player.name).toLowerCase() === String(window.roomSession.hostName || '').toLowerCase()) player.uid = this.authUid; });
      await this.write({
        createdAt: Date.now(),
        hostUid: this.authUid,
        hostId: this.authUid,
        turnNumber: 0,
        gameEpoch: 0,
        turnIndex: 0,
        turnUid: state.players[0]?.uid || null,
        players: window.roomSession.hostParticipates ? { [this.authUid]: { uid: this.authUid, name: window.roomSession.hostName, avatar: '🦁', score: 0, joinedAt: Date.now() } } : {},
        spectators: {},
        roomMode: { hostName: window.roomSession.hostName, hostParticipates: Boolean(window.roomSession.hostParticipates) },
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
    this.pollTimer = setInterval(() => { if (!document.hidden) this.poll(); }, isHost ? 350 : 650);
    if (isHost) this.startRoomStageSync();
  },

  async waitForHostSession() {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const response = await roomFetch(this.sessionRef, { cache: 'no-store' }, 7000);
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
    let response = await roomFetch(this.sessionRef, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 10000);
    if (response.status === 401) {
      await this.authenticate(true);
      this.sessionRef = `${this.roomBaseRef}/session.json?auth=${encodeURIComponent(this.authToken)}`;
      response = await roomFetch(this.sessionRef, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }, 10000);
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || `Firebase fout (${response.status}).`);
    }
  },

  async submitAction(action) {
    if (!this.connected || window.roomSession.isHost || this.pendingActionVersion !== null) return false;
    if (window.roomSession.myParticipates === false) return false;
    await this.authenticate();
    if (this.pendingActionVersion !== null || !this.connected) return false;
    const turnNumber = Number(window.roomSession.turnNumber ?? this.turnNumber);
    const payload = { ...action, playerId: this.authUid, turnNumber, ts: Date.now(), name: window.roomSession.myPlayerName };
    this.pendingActionVersion = turnNumber;
    this.pendingActionStamp = payload.ts;
    const stage = document.getElementById('game-stage');
    if (stage) { stage.dataset.actionPending = 'true'; stage.style.pointerEvents = 'none'; }
    try {
      const url = `${this.roomBaseRef}/session/actions/${encodeURIComponent(this.authUid)}.json?auth=${encodeURIComponent(this.authToken)}`;
      const response = await roomFetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }, 10000);
      if (!response.ok) throw new Error('Zet geweigerd');
      clearTimeout(this.pendingActionTimer);
      this.pendingActionTimer = setTimeout(() => {
        if (this.pendingActionVersion === turnNumber) {
          this.pendingActionVersion = null;
          if (this.pendingBoardNoticeRevision) {
            this.pendingBoardNoticeRevision = null;
            remoteBoardNoticeRevision = null;
            if (lastRoomBoardNoticeSession) renderRoomBoardNotice(lastRoomBoardNoticeSession);
          }
          if (stage) { stage.dataset.actionPending = 'false'; stage.style.pointerEvents = ''; }
        }
      }, 12000);
      return true;
    } catch (error) {
      this.pendingActionVersion = null;
      if (stage) { stage.dataset.actionPending = 'false'; stage.style.pointerEvents = ''; }
      throw error;
    }
  },

  async writePrivate(uid, data) {
    if (!window.roomSession.isHost || !uid || !this.roomBaseRef) return;
    await this.authenticate();
    const url = `${this.roomBaseRef}/privateHands/${encodeURIComponent(uid)}/gameData.json?auth=${encodeURIComponent(this.authToken)}`;
    const response = await roomFetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }, 10000);
    if (!response.ok) throw new Error('Privéspelstatus opslaan mislukt.');
  },

  async writeSessionChild(path, data) {
    if (!this.roomBaseRef) throw new Error('Geen verbonden kamer.');
    await this.authenticate();
    const url = `${this.roomBaseRef}/session/${path}.json?auth=${encodeURIComponent(this.authToken)}`;
    const response = await roomFetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }, 10000);
    if (!response.ok) throw new Error('Kameractie is geweigerd.');
  },

  async removeGuestAction(uid) {
    if (!window.roomSession.isHost || !this.roomBaseRef) return;
    const url = `${this.roomBaseRef}/session/actions/${encodeURIComponent(uid)}.json?auth=${encodeURIComponent(this.authToken)}`;
    await roomFetch(url, { method: 'DELETE' }, 5000).catch(() => {});
  },

  async readPrivate() {
    if (!this.roomBaseRef || !this.authUid || window.roomSession.isHost) return null;
    await this.authenticate();
    const url = `${this.roomBaseRef}/privateHands/${encodeURIComponent(this.authUid)}/gameData.json?auth=${encodeURIComponent(this.authToken)}`;
    const response = await roomFetch(url, { cache: 'no-store' }, 5000);
    return response.ok ? response.json() : null;
  },

  async poll() {
    if (!this.sessionRef || this.polling) return;
    this.polling = true;
    try {
      let response = await roomFetch(this.sessionRef, { cache: 'no-store' }, 5000);
      if (response.status === 401) {
        await this.authenticate(true);
        this.sessionRef = `${this.roomBaseRef}/session.json?auth=${encodeURIComponent(this.authToken)}`;
        response = await roomFetch(this.sessionRef, { cache: 'no-store' }, 5000);
      }
      if (!response.ok) { this.notePollFailure(); return; }
      this.consecutivePollErrors = 0;
      const session = await response.json();
      if (!session) {
        this.missingSessionReads = (this.missingSessionReads || 0) + 1;
        if (!window.roomSession.isHost && window.liveRoom.code && this.missingSessionReads >= 3 && Date.now() - (this.firstMissingSessionAt || Date.now()) > 2500) {
          await window.leaveRoomFromDevice(true);
        } else if (!this.firstMissingSessionAt) this.firstMissingSessionAt = Date.now();
        return;
      }
      this.missingSessionReads = 0;
      this.firstMissingSessionAt = 0;
      const fingerprintParts = [
        session.gameId, session.startingGameId, session.mode, session.turnIndex, session.turnNumber, session.turnUid, session.gameEpoch, JSON.stringify(session.fishState || null), JSON.stringify(session.actionReceipt || null), JSON.stringify(session.boardNotice || null), session.privateHandsVersion, session.privatePromptVersion,
        session.stageHtml || '', JSON.stringify(session.gameData || null), JSON.stringify(session.players || null),
        JSON.stringify(session.spectators || null), JSON.stringify(session.roomMode || null),
        JSON.stringify(session.playersSnapshot || null), JSON.stringify(session.actions || null),
        JSON.stringify(session.kahootAnswers || null), JSON.stringify(session.votes || null),
        session.kahootIndex, session.stemIdx, session.buzzGo, session.buzzWinner, session.startedAt
      ];
      if (fingerprintParts.length === this.lastApplyParts.length && fingerprintParts.every((value, index) => value === this.lastApplyParts[index])) return;
      this.lastApplyParts = fingerprintParts;
      if (!window.roomSession.isHost && ['thirtySeconds', 'charades', 'verbodenWoord'].includes(session.gameId)) {
        const version = session.privatePromptVersion || '';
        const isActive = session.turnUid === this.authUid && window.roomSession.myParticipates !== false;
        if (isActive && version && this.lastPromptReadVersion !== version && Date.now() - (this.lastPromptReadAt || 0) > 1200) {
          this.lastPromptReadAt = Date.now();
          const privateData = await this.readPrivate().catch(() => null);
          if (privateData?.version === version) {
            this.lastPromptReadVersion = version;
            this.lastPromptData = privateData;
          }
        }
        session.privateGameData = isActive ? (this.lastPromptData || null) : null;
      } else if (!window.roomSession.isHost && ((session.gameData && PRIVATE_ROOM_GAME_IDS.includes(session.gameId)) || ['pesten', 'rumikub'].includes(session.gameId))) {
        session.privateGameData = await this.readPrivate().catch(() => null);
      }
      this.apply(session);
      if (!window.roomSession.isHost && session.turnUid === this.authUid && session.privatePromptVersion && ['thirtySeconds', 'charades', 'verbodenWoord'].includes(session.gameId) && this.lastPromptReadVersion !== session.privatePromptVersion) this.lastApplyParts = [];
    } catch (err) {
      this.notePollFailure();
    } finally {
      this.polling = false;
    }
  },

  notePollFailure() {
    this.consecutivePollErrors += 1;
    const status = document.getElementById('qr-connection-status');
    if (this.consecutivePollErrors >= 3 && status) status.textContent = '⚠️ Verbinding wordt hersteld…';
    if (this.consecutivePollErrors >= 3 && Date.now() - this.lastConnectionNoticeAt > 30000) {
      this.lastConnectionNoticeAt = Date.now();
      if (typeof showToast === 'function') showToast('⚠️ Kamerverbinding hapert. Opnieuw verbinden…');
    }
  },

  apply(session) {
    if (!session) return;
    window.roomSession.turnNumber = Number(session.turnNumber) || 0;
    window.roomSession.boardControllerOnly = false;
    window.roomSession.gameEpoch = Number(session.gameEpoch) || 0;
    if (!window.roomSession.isHost) renderRoomBoardNotice(session);
    if (!window.roomSession.isHost) {
      if (this.gameEpoch !== window.roomSession.gameEpoch) resetQuestionSession();
      this.gameEpoch = window.roomSession.gameEpoch;
    }
    if (this.pendingBoardNoticeRevision && session.boardNotice?.revision !== this.pendingBoardNoticeRevision) {
      this.pendingBoardNoticeRevision = null;
      this.pendingActionVersion = null;
      clearTimeout(this.pendingActionTimer);
      const stage = document.getElementById('game-stage');
      if (stage) { stage.dataset.actionPending = 'false'; stage.style.pointerEvents = ''; }
    }
    const receipt = session.actionReceipt;
    const acknowledged = receipt?.uid === this.authUid && Number(receipt.ts) === this.pendingActionStamp &&
      Number(receipt.epoch) === Number(session.gameEpoch);
    if (acknowledged && this.pendingBoardNoticeRevision) {
      this.pendingBoardNoticeRevision = null;
      remoteBoardNoticeRevision = null;
      renderRoomBoardNotice(session);
    }
    if (this.pendingActionVersion !== null && (Number(session.turnNumber) > this.pendingActionVersion || acknowledged)) {
      this.pendingActionVersion = null;
      clearTimeout(this.pendingActionTimer);
      const pendingStage = document.getElementById('game-stage');
      if (pendingStage) { pendingStage.dataset.actionPending = 'false'; pendingStage.style.pointerEvents = ''; }
    }
    const playersById = session.players || {};
    const remotePlayers = Object.keys(playersById).map((id) => {
      const p = playersById[id];
      return { name: p.name, avatar: p.avatar || '🦊', score: Number(p.score) || 0, uid: p.uid || id };
    }).filter((p) => p.name);

    if (window.roomSession.isHost) {
      this.applyGuestActions(session);
      const previousGuestNames = new Set(window.roomSession.joinedGuests.map(g => g.name.toLowerCase()));
      const remoteNames = new Set(remotePlayers.map(p => p.name.toLowerCase()));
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
      const removedNames = [...previousGuestNames].filter(name => !remoteNames.has(name));
      if (removedNames.length) {
        window.roomSession.joinedGuests = window.roomSession.joinedGuests.filter(g => remoteNames.has(g.name.toLowerCase()));
        state.players = state.players.filter(p => !removedNames.includes(p.name.toLowerCase()));
        rosterChanged = true;
      }
      const remoteSpectators = Object.values(session.spectators || {}).map(s => ({ name: s.name, avatar: s.avatar || '👀' })).filter(s => s.name);
      window.roomSession.joinedSpectators = remoteSpectators;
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
        window.roomSession.buzzWinner = session.players?.[session.buzzWinner]?.name || session.buzzWinner;
        if (typeof playAlarmBellSound === 'function') playAlarmBellSound();
        if (state.currentGameId === 'snelleVinger') renderSnelleVinger();
      }
    } else {
      const sharedPlayers = Array.isArray(session.playersSnapshot) ? session.playersSnapshot : remotePlayers;
      if (Array.isArray(session.playersSnapshot) || sharedPlayers.length) state.players = sharedPlayers;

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
      window.roomSession.buzzWinner = session.buzzWinner ? (session.players?.[session.buzzWinner]?.name || session.buzzWinner) : null;

      if (session.gameId) {
        const changed = state.currentGameId !== session.gameId;
        state.currentGameId = session.gameId;
        delete document.getElementById('game-stage')?.dataset.startingGame;
        state.mode = session.mode || state.mode;
        state.turnIndex = Number.isInteger(session.turnIndex) ? session.turnIndex : 0;
        const gameScreen = document.getElementById('game-screen');
        if (changed || (gameScreen && !gameScreen.classList.contains('active'))) {
          const game = GAMES.find(item => item.id === state.currentGameId);
          const title = document.getElementById('active-game-title');
          if (title && game) title.textContent = game.title.toUpperCase();
          showScreen('game-screen');
          const stage = document.getElementById('game-stage');
          if (stage && !SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) {
            stage.innerHTML = '<div class="prompt-card"><div class="prompt-text">⏳ Spelstatus ophalen…</div></div>';
            this.lastRemoteStageHtml = '';
          }
        }
        if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) {
          if (state.currentGameId === 'kartRace') window.mountKartRace?.();
          if (state.currentGameId === 'kahoot') renderKahoot();
          if (state.currentGameId === 'stemRonde') renderStemRonde();
          if (state.currentGameId === 'wieVanDeTwee') renderWieVanDeTwee();
          if (state.currentGameId === 'snelleVinger') renderSnelleVinger();
        }
        if (state.currentGameId === 'krokodil') window.mountRoomFish?.(session.fishState);
        if (state.currentGameId !== 'krokodil' && !PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId) && !SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) {
          const stage = document.getElementById('game-stage');
          if (stage && session.stageHtml && this.lastRemoteStageHtml !== session.stageHtml) {
            stage.innerHTML = session.stageHtml;
            this.lastRemoteStageHtml = session.stageHtml;
          }
          if (['thirtySeconds', 'charades', 'verbodenWoord'].includes(state.currentGameId)) applyRoomPrivatePrompt(session.privateGameData, session.privatePromptVersion);
          if (state.currentGameId === 'pesten') applyPestenPrivateHand(session.privateGameData);
          if (state.currentGameId === 'rumikub') applyTafelruziePrivateRack(session.privateGameData);
        }
        enforceMyTurnOnStage();
      } else if (session.startingGameId) {
        const game = GAMES.find(item => item.id === session.startingGameId);
        const screen = document.getElementById('game-screen');
        const stage = document.getElementById('game-stage');
        if (!screen?.classList.contains('active')) showScreen('game-screen');
        state.currentGameId = null;
        const title = document.getElementById('active-game-title');
        if (title && game) title.textContent = game.title.toUpperCase();
        if (stage && stage.dataset.startingGame !== session.startingGameId) {
          stage.dataset.startingGame = session.startingGameId;
          stage.innerHTML = '<div class="prompt-card"><div class="prompt-text">⏳ Spel wordt gestart…</div><p>Je blijft verbonden met de kamer.</p></div>';
        }
      } else {
        const gameScreen = document.getElementById('game-screen');
        if (gameScreen?.classList.contains('active')) {
          state.currentGameId = null;
          if (typeof window.enterHub === 'function') window.enterHub();
          applyGuestHubLock();
        }
      }
      if (session.gameId && PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId) && session.gameData && typeof window.applyPrivateRoomGameData === 'function') {
        window.applyPrivateRoomGameData(session.gameData, session.privateGameData);
      }
    }
  },

  async join(name, avatar, participates = true) {
    if (!this.sessionRef) throw new Error('Niet verbonden met een kamer.');
    const collection = participates ? 'players' : 'spectators';
    const url = `${this.roomBaseRef}/session/${collection}/${encodeURIComponent(this.authUid)}.json?auth=${encodeURIComponent(this.authToken)}`;
    const response = await roomFetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: this.authUid, name: name.trim(), avatar: avatar || '🦁', ...(participates ? { score: 0 } : {}), joinedAt: Date.now() }) }, 10000);
    if (!response.ok) throw new Error('Deelnemen aan de kamer is niet gelukt.');
    this.connected = true;
    window.liveRoom.connected = true;
  },

  async publishGame() {
    if (!window.roomSession.isHost || !this.sessionRef) return;
    await this.publishPlayers();
    const activePlayer = state.players[state.turnIndex % Math.max(1, state.players.length)];
    const activeUid = activePlayer?.uid || (String(activePlayer?.name || '').toLowerCase() === String(window.roomSession.hostName || '').toLowerCase() && window.roomSession.hostParticipates ? this.authUid : null);
    await this.write({
      gameId: state.currentGameId,
      startingGameId: null,
      mode: state.mode,
      turnIndex: state.turnIndex,
      turnNumber: this.turnNumber,
      gameEpoch: this.gameEpoch,
      turnUid: activeUid,
      kahootIndex: window.roomSession.kahootIndex,
      kahootAnswers: {},
      stemIdx: window.roomSession.stemIdx,
      votes: {},
      buzzGo: window.roomSession.buzzGo,
      buzzWinner: window.roomSession.buzzWinner,
      startedAt: Date.now(),
      stageHtml: ['kartRace', 'krokodil'].includes(state.currentGameId) ? null : roomStageSnapshot()
    });
    this.stageSyncPaused = false;
    this.lastHostStageHtml = ['kartRace', 'krokodil'].includes(state.currentGameId) ? '' : roomStageSnapshot();
    if (document.getElementById('game-stage')?.querySelector('canvas')) this.lastRoomCanvasSyncAt = Date.now();
  },

  async prepareGameStart(nextGameId = null) {
    this.stageSyncPaused = true;
    if (this.stageSyncPromise) await this.stageSyncPromise;
    this.lastPromptReadVersion = null;
    this.lastPromptData = null;
    this.promptSignature = null;
    this.gameEpoch += 1;
    this.turnNumber += 1;
    this.lastRoomActionTs = {};
    this.processingAction = false;
    this.pendingActionVersion = null;
    clearTimeout(this.pendingActionTimer);
    clearTimeout(this.buzzStartTimer);
    this.lastHostStageHtml = '';
    this.lastRemoteStageHtml = '';
    try {
      await this.write({ gameId: null, startingGameId: nextGameId, fishState: null, actionReceipt: null, gameData: null, stageHtml: null, actions: null, turnUid: null, turnIndex: 0, turnNumber: this.turnNumber, gameEpoch: this.gameEpoch, privateHandsVersion: null, privatePromptVersion: null, boardNotice: null, kahootAnswers: null, votes: null, buzzGo: false, buzzWinner: null });
    } catch (error) { this.stageSyncPaused = false; throw error; }
    if (!nextGameId) this.stageSyncPaused = false;
  },

  async publishTurn() {
    if (!window.roomSession.isHost || !this.sessionRef) return;
    await this.publishPlayers();
    this.turnNumber += 1;
    const activePlayer = state.players[state.turnIndex % Math.max(1, state.players.length)];
    const activeUid = activePlayer?.uid || (String(activePlayer?.name || '').toLowerCase() === String(window.roomSession.hostName || '').toLowerCase() && window.roomSession.hostParticipates ? this.authUid : null);
    await this.write({ turnIndex: state.turnIndex, turnNumber: this.turnNumber, turnUid: activeUid });
    if (typeof enforceMyTurnOnStage === 'function') enforceMyTurnOnStage();
  },

  async publishPlayers() {
    if (!window.roomSession.isHost || !this.sessionRef) return;
    const playersSnapshot = state.players.map((player) => ({
      name: player.name,
      avatar: player.avatar || '🦁',
      score: Number(player.score) || 0,
      uid: player.uid || (String(player.name).toLowerCase() === String(window.roomSession.hostName || '').toLowerCase() ? this.authUid : null)
    }));
    await this.write({ playersSnapshot });
  }
};

const BOARD_NOTICE_GAMES = ['ganzenbord', 'triviant', 'vierkant', 'mensErgerJeNiet', 'vierOpEenRij', 'boterKaasEieren', 'schaken'];
let gooseNotice = null;
let boardNoticeTimer = null;

function publishBoardNotice(notice) {
  const room = window.roomEngine;
  if (!room?.connected || !window.roomSession?.isHost) return;
  room.currentBoardNotice = notice;
  const code = room.code;
  room.boardNoticeQueue = (room.boardNoticeQueue || Promise.resolve()).catch(() => {}).then(() => {
    if (room.connected && room.code === code) return room.writeSessionChild('boardNotice', notice);
  }).catch(() => {});
}

window.showBoardAnnouncement = function(title, text) {
  if (typeof showToast === 'function') showToast(text);
  if (!window.roomEngine?.connected || !window.roomSession?.isHost) return;
  const id = String(Date.now()) + Math.random().toString(36).slice(2);
  publishBoardNotice({ id, revision: id, kind: 'announcement', gameId: state.currentGameId, title, text,
    controllerOnly: false });
  clearTimeout(boardNoticeTimer);
  boardNoticeTimer = setTimeout(() => {
    if (window.roomEngine.currentBoardNotice?.id === id) publishBoardNotice(null);
  }, 3500);
};

function observeGooseNotice() {
  const modal = document.getElementById('goose-action-modal');
  if (!modal) return;
  const update = () => {
    const room = window.roomEngine;
    if (!room?.connected || !window.roomSession?.isHost || state.currentGameId !== 'ganzenbord') {
      gooseNotice = null;
      return;
    }
    if (!modal.classList.contains('open')) {
      if (gooseNotice && room.currentBoardNotice?.id === gooseNotice.id) publishBoardNotice(null);
      gooseNotice = null;
      return;
    }
    const extra = document.getElementById('goose-modal-extra');
    const buttons = [...(extra?.querySelectorAll('button') || []), document.getElementById('goose-modal-ok-btn')].filter(Boolean);
    const payload = {
      kind: 'dialog', gameId: 'ganzenbord',
      icon: document.getElementById('goose-modal-icon')?.textContent || '🎲',
      title: document.getElementById('goose-modal-title')?.textContent || 'Bordmelding',
      text: document.getElementById('goose-modal-text')?.textContent || '',
      extra: extra?.querySelector('.goose-question-card')?.textContent ||
        extra?.querySelector('#goose-wheel-result, #goose-room-wheel-result')?.textContent || '',
      buttons: buttons.map(button => ({ label: button.textContent.trim(), disabled: button.disabled || button.style.display === 'none' })),
      controllerOnly: false
    };
    const signature = JSON.stringify(payload);
    if (gooseNotice?.signature === signature) return;
    if (!gooseNotice || gooseNotice.title !== payload.title) gooseNotice = {
      id: String(Date.now()) + Math.random().toString(36).slice(2), title: payload.title
    };
    gooseNotice.signature = signature;
    const revision = String(Date.now()) + Math.random().toString(36).slice(2);
    publishBoardNotice({ ...payload, id: gooseNotice.id, revision });
  };
  new MutationObserver(update).observe(modal, { attributes: true, childList: true, subtree: true, characterData: true });
}

window.applyRoomBoardNoticeAction = function(id, revision, index) {
  const notice = window.roomEngine?.currentBoardNotice;
  if (!notice || notice.kind !== 'dialog' || notice.id !== id || notice.revision !== revision || !Number.isInteger(index)) return;
  const modal = document.getElementById('goose-action-modal');
  if (!modal?.classList.contains('open')) return;
  const buttons = [...(document.getElementById('goose-modal-extra')?.querySelectorAll('button') || []), document.getElementById('goose-modal-ok-btn')].filter(Boolean);
  if (buttons[index] && !buttons[index].disabled && buttons[index].style.display !== 'none') buttons[index].click();
};

function roomStageChildIndex(parent, node) {
  const children = parent.id === 'game-stage'
    ? Array.from(parent.children).filter(el => el.id !== 'my-turn-lock-banner')
    : Array.from(parent.children);
  return children.indexOf(node);
}
function roomStageChildAt(parent, index) {
  if (!parent) return null;
  const children = parent.id === 'game-stage'
    ? Array.from(parent.children).filter(el => el.id !== 'my-turn-lock-banner')
    : parent.children;
  return children[index];
}
let lastRoomBoardNoticeSession = null;
let remoteBoardNoticeRevision = null;
let remoteBoardNoticeTimer = null;
function renderRoomBoardNotice(session) {
  lastRoomBoardNoticeSession = session;
  let modal = document.getElementById('room-board-notice');
  const notice = session.boardNotice;
  if (!notice || notice.gameId !== session.gameId || notice.controllerOnly || window.roomSession.isHost) {
    if (modal) modal.classList.remove('open');
    remoteBoardNoticeRevision = null;
    clearTimeout(remoteBoardNoticeTimer);
    return;
  }
  const noticeKey = `${notice.revision}:${session.turnUid || ''}`;
  if (remoteBoardNoticeRevision === noticeKey) return;
  remoteBoardNoticeRevision = noticeKey;
  clearTimeout(remoteBoardNoticeTimer);
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'room-board-notice';
    modal.className = 'modal-backdrop';
    modal.innerHTML = '<div class="modal-card" style="text-align:center"><div data-notice-icon style="font-size:3.2rem"></div><div data-notice-title style="font-family:Fredoka,sans-serif;font-size:1.45rem;color:var(--neon-yellow)"></div><p data-notice-text style="margin:10px 0;color:#e5e7eb"></p><p data-notice-extra style="margin:10px 0;color:var(--neon-cyan)"></p><div data-notice-buttons style="display:flex;flex-direction:column;gap:8px"></div><p data-notice-wait style="color:var(--text-muted)"></p></div>';
    document.body.append(modal);
  }
  modal.querySelector('[data-notice-icon]').textContent = notice.icon || '🎲';
  modal.querySelector('[data-notice-title]').textContent = notice.title || 'Bordmelding';
  modal.querySelector('[data-notice-text]').textContent = notice.text || '';
  modal.querySelector('[data-notice-extra]').textContent = notice.extra || '';
  const buttons = modal.querySelector('[data-notice-buttons]');
  buttons.replaceChildren();
  const canAct = window.roomSession.myParticipates !== false && session.turnUid === window.roomEngine.authUid;
  modal.querySelector('[data-notice-wait]').textContent = notice.kind === 'dialog' && !canAct ? 'Wacht op de speler aan de beurt.' : '';
  if (notice.kind === 'dialog' && canAct) {
    (notice.buttons || []).forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'primary-btn cyan';
      button.textContent = item.label;
      button.disabled = Boolean(item.disabled);
      button.onclick = async () => {
        if (window.roomEngine.pendingActionVersion !== null) return;
        window.roomEngine.pendingBoardNoticeRevision = notice.revision;
        buttons.querySelectorAll('button').forEach(b => { b.disabled = true; });
        try {
          const sent = await window.roomEngine.submitAction({ type: 'boardNotice', noticeId: notice.id, revision: notice.revision, buttonIndex: index });
          if (!sent) throw new Error('Zet niet verzonden');
        } catch (error) {
          window.roomEngine.pendingBoardNoticeRevision = null;
          buttons.querySelectorAll('button').forEach((b, i) => { b.disabled = Boolean(notice.buttons[i]?.disabled); });
          showToast('⚠️ Zet doorsturen is niet gelukt.');
        }
      };
      buttons.append(button);
    });
  }
  modal.classList.add('open');
  if (notice.kind === 'announcement') remoteBoardNoticeTimer = setTimeout(() => modal.classList.remove('open'), 3500);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observeGooseNotice, { once: true });
else observeGooseNotice();
const ROOM_PRIVATE_PROMPT_GAMES = ['thirtySeconds', 'charades', 'verbodenWoord'];

window.roomPromptText = function(text) {
  const room = window.roomEngine;
  const active = typeof currentPlayer === 'function' ? currentPlayer() : null;
  const connected = Boolean(room?.connected && window.liveRoom?.code);
  const ownTurn = !connected || Boolean(window.roomSession?.isHost && window.roomSession.hostParticipates && active &&
    ((active.uid && active.uid === room.authUid) || (!active.uid && String(active.name).toLowerCase() === String(window.roomSession.hostName).toLowerCase())));
  if (!ownTurn) return '🔒 Privé kaart';
  const span = document.createElement('span');
  span.textContent = String(text ?? '');
  return span.innerHTML;
};

window.publishRoomPrivatePrompt = function(gameId, items) {
  const room = window.roomEngine;
  if (!room?.connected || !window.roomSession?.isHost || !ROOM_PRIVATE_PROMPT_GAMES.includes(gameId)) return;
  const active = currentPlayer();
  if (!active) return;
  const uid = active.uid || (window.roomSession.hostParticipates && String(active.name).toLowerCase() === String(window.roomSession.hostName).toLowerCase() ? room.authUid : null);
  if (!uid) return;
  const values = Array.isArray(items) ? items.map(String) : [];
  const signature = JSON.stringify([room.gameEpoch, gameId, uid, state.turnIndex, values]);
  if (room.promptSignature === signature) return;
  room.promptSignature = signature;
  const version = String(room.gameEpoch) + ':' + Date.now() + ':' + Math.random().toString(36).slice(2);
  const data = { gameId, gameEpoch: room.gameEpoch, playerUid: uid, turnIndex: state.turnIndex, version, items: values };
  room.promptWriteQueue = (room.promptWriteQueue || Promise.resolve()).catch(() => {}).then(async () => {
    if (room.promptSignature !== signature || !room.connected) return;
    await room.writePrivate(uid, data);
    if (room.promptSignature === signature && room.connected) await room.writeSessionChild('privatePromptVersion', version);
  }).catch(() => { if (room.promptSignature === signature) room.promptSignature = null; });
};

function applyRoomPrivatePrompt(data, version) {
  const stage = document.getElementById('game-stage');
  if (!stage) return;
  const valid = data && data.gameId === state.currentGameId && data.version === version &&
    Number(data.gameEpoch) === Number(window.roomEngine.gameEpoch) &&
    data.playerUid === window.roomEngine.authUid && Number(data.turnIndex) === Number(state.turnIndex);
  stage.querySelectorAll('[data-room-private-text]').forEach(element => {
    const index = Number(element.dataset.roomPrivateText);
    element.textContent = valid && Array.isArray(data.items) && typeof data.items[index] === 'string'
      ? data.items[index] : '🔒 Privé kaart';
  });
}
const fishCanvasSnapshots = new WeakMap();
function roomStageSnapshot() {
  const stage = document.getElementById('game-stage');
  if (!stage) return '';
  const clone = stage.cloneNode(true);
  clone.dataset.turnLocked = 'false';
  clone.dataset.actionPending = 'false';
  clone.style.removeProperty('pointer-events');
  clone.querySelector('#my-turn-lock-banner')?.remove();
  clone.querySelectorAll('[data-room-host-only="true"] button,[data-room-host-only="true"]').forEach((control) => {
    if ('disabled' in control) control.disabled = true;
  });
  const sourceCanvases = stage.querySelectorAll('canvas');
  const mirrorCanvases = clone.querySelectorAll('canvas');
  mirrorCanvases.forEach((canvas, index) => {
    try {
      const image = document.createElement('img');
      image.id = canvas.id;
      image.className = canvas.className;
      image.dataset.roomCanvas = 'true';
      const source = sourceCanvases[index];
      const fishKey = state.currentGameId === 'krokodil'
        ? stage.querySelectorAll('[data-fish-tooth]:disabled').length : null;
      const cached = fishKey === null ? null : fishCanvasSnapshots.get(source);
      if (cached?.key === fishKey) {
        image.src = cached.src;
        image.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;touch-action:none;';
        canvas.replaceWith(image);
        return;
      }
      const scale = Math.min(1, 420 / Math.max(source.width || source.clientWidth, source.height || source.clientHeight));
      const compact = document.createElement('canvas');
      compact.width = Math.max(1, Math.round((source.width || source.clientWidth) * scale));
      compact.height = Math.max(1, Math.round((source.height || source.clientHeight) * scale));
      compact.getContext('2d').drawImage(source, 0, 0, compact.width, compact.height);
      image.src = compact.toDataURL('image/jpeg', 0.56);
      if (fishKey !== null) fishCanvasSnapshots.set(source, { key: fishKey, src: image.src });
      image.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;touch-action:none;';
      canvas.replaceWith(image);
    } catch (error) {}
  });
  clone.querySelectorAll('[data-room-private-text]').forEach(element => { element.textContent = '🔒 Privé kaart'; });
  clone.querySelectorAll('[data-room-private]').forEach((element) => {
    element.innerHTML = '<div style="padding:14px;text-align:center;color:#94a3b8;font-weight:800;">🔒 Privé voor de speler aan de beurt</div>';
  });
  if (state.currentGameId === 'rumikub') clone.querySelector('[data-tafelruzie-play]')?.removeAttribute('disabled');
  return clone.innerHTML;
}

function applyPestenPrivateHand(privateData) {
  const box = document.getElementById('pesten-private-hand');
  if (!box || privateData?.gameId !== 'pesten' || Number(privateData.gameEpoch) !== Number(window.roomEngine.gameEpoch)) return;
  const hand = Array.isArray(privateData.hand) ? privateData.hand : [];
  const isTurn = Number(privateData.turnIndex) === Number(state.turnIndex);
  box.innerHTML = `<div style="display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:7px;overflow:auto;">${hand.map((card, i) => { const playable = Boolean(privateData.playable?.[i]) && isTurn; return `<button type="button" class="mini-card ${card.color}" data-pesten-card="${i}" ${playable ? '' : 'disabled'} style="width:clamp(42px,8vw,60px);height:clamp(62px,11vw,86px);font-size:1.1rem;cursor:${playable ? 'pointer' : 'not-allowed'};opacity:${playable ? 1 : .48};"><span>${card.txt}</span><span style="font-size:1.3rem;">${card.sym}</span></button>`; }).join('')}</div>`;
}

function applyTafelruziePrivateRack(privateData) {
  const hand = document.querySelector('.tafelruzie-hand');
  if (!hand || privateData?.gameId !== 'rumikub' || Number(privateData.gameEpoch) !== Number(window.roomEngine.gameEpoch)) return;
  const tiles = Array.isArray(privateData.rack) ? privateData.rack : [];
  const selectedIds = new Set(privateData.selectedIds || []);
  hand.innerHTML = tiles.map(tile => `<button type="button" class="tafelruzie-tile tafelruzie-hand-tile ${selectedIds.has(tile.id) ? 'selected' : ''}" data-tafelruzie-id="${String(tile.id).replace(/[&<>"']/g, '')}" style="--tile-color:${String(tile.hex || '#64748b').replace(/[^#a-fA-F0-9]/g, '')};">${tile.joker ? '★' : (['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII'][tile.value] || tile.value)}</button>`).join('');
  const play = document.querySelector('[data-tafelruzie-play]');
  if (play) play.disabled = selectedIds.size < 3;
}

window.createRoomAsHost = function() {
  const name = (document.getElementById('host-room-name')?.value || '').trim();
  if (!name) {
    showToast('⚠️ Vul eerst jouw naam in.');
    document.getElementById('host-room-name')?.focus();
    return;
  }
  window.roomSession.localPlayersSnapshot = state.players.map(player => ({ ...player }));
  window.roomSession.hostName = name;
  window.roomSession.hostParticipates = document.querySelector('input[name="host-room-role"]:checked')?.value !== 'spectator';
  window.roomSession.isHost = true;
  state.players = window.roomSession.hostParticipates ? [{ name, avatar: '🦁', score: 0 }] : [];
  state.turnIndex = 0;
  window.liveRoom.code = Math.random().toString(36).substring(2, 6).toUpperCase();
  const setup = document.getElementById('host-room-setup');
  if (setup) setup.style.display = 'none';
  window.openQrModal();
};

window.updateRoomLeaveButtons = function() {
  const isJoinedGuest = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  ['hub-leave-room-btn', 'game-leave-room-btn'].forEach(id => {
    const button = document.getElementById(id);
    if (button) button.style.display = isJoinedGuest ? 'inline-flex' : 'none';
  });
};
window.openQrModal = function() {
  const modal = document.getElementById('qr-modal');
  const isGuest = Boolean(window.liveRoom.code && !window.roomSession.isHost);
  const roleBadge = document.getElementById('qr-role-badge');
  const qrBox = document.getElementById('real-qr-box');
  const joinBox = document.getElementById('qr-join-box');
  const joinPlayersBox = document.getElementById('qr-connected-players-box');
  const leaveBtn = document.getElementById('leave-room-btn');
  const hostSetup = document.getElementById('host-room-setup');
  window.updateRoomLeaveButtons();
  if (!isGuest && !window.liveRoom.code && !window.roomEngine.connected) {
    if (hostSetup) hostSetup.style.display = 'block';
    if (qrBox) qrBox.parentElement.style.display = 'none';
    if (joinBox) joinBox.style.display = 'block';
    if (joinPlayersBox) joinPlayersBox.style.display = 'none';
    if (modal) { modal.style.display = 'flex'; modal.classList.add('open'); }
    return;
  }
  if (hostSetup) hostSetup.style.display = 'none';
  if (isGuest) {
    if (roleBadge) roleBadge.textContent = `${window.roomSession.myParticipates === false ? '👀 Kijkt mee als' : '🎮 Speelt mee als'} ${window.roomSession.myAvatar} ${window.roomSession.myPlayerName}`;
    if (qrBox) qrBox.parentElement.style.display = 'inline-block';
    const guestBase = new URL('./', window.location.href).href;
    drawRealQrToCanvas(null, guestBase + '?r=' + encodeURIComponent(window.liveRoom.code));
    if (joinBox) joinBox.style.display = 'none';
    if (joinPlayersBox) joinPlayersBox.style.display = 'none';
    document.getElementById('qr-join-url').textContent = `Kamer ${window.liveRoom.code}`;
    document.getElementById('qr-connection-status').textContent = window.roomSession.myParticipates === false
      ? '👀 Je bent gekoppeld als kijker.'
      : (document.getElementById('game-screen')?.classList.contains('active') ? '🎮 Je speelt mee in de kamer.' : '⏳ Je wacht op de spelleider.');
    if (leaveBtn) leaveBtn.style.display = 'block';
    if (modal) { modal.style.display = 'flex'; modal.classList.add('open'); }
    return;
  }
  if (roleBadge) roleBadge.textContent = `👑 ${window.roomSession.hostName || 'Spelleider'} · ${window.roomSession.hostParticipates ? 'speelt mee' : 'kijkt mee'}`;
  if (qrBox) qrBox.parentElement.style.display = 'inline-block';
  if (joinBox) joinBox.style.display = 'block';
  if (joinPlayersBox) joinPlayersBox.style.display = 'block';
  if (leaveBtn) leaveBtn.style.display = window.roomEngine.connected ? 'block' : 'none';
  const code = window.liveRoom.code || Math.random().toString(36).substring(2, 6).toUpperCase();
  window.liveRoom.code = code;
  window.roomSession.isHost = true;

  const baseUrl = window.location.protocol === 'https:' || window.location.protocol === 'http:'
    ? new URL('./', window.location.href).href
    : 'https://do525.github.io/Are-you-ready/';
  const joinUrl = `${baseUrl}?r=${code}`;

  const canvas = document.getElementById('dynamic-qr-canvas');
  const urlEl = document.getElementById('qr-join-url');
  const statusEl = document.getElementById('qr-connection-status');

  drawRealQrToCanvas(canvas, joinUrl);
  if (urlEl) urlEl.textContent = `Kamercode: ${code}`;
  if (statusEl) statusEl.textContent = window.roomEngine.connected ? `✅ Kamer ${code} is live!` : '⏳ Verbinding maken met de kamer...';

  if (modal) {
    modal.style.display = 'flex';
    modal.classList.add('open');
  }

  if (window.roomEngine.connected || window.roomEngine.connecting) return;
  window.roomEngine.connecting = true;
  window.roomEngine.connect(code, true)
    .then(() => {
      window.roomEngine.connecting = false;
      if (statusEl) statusEl.textContent = `✅ Kamer ${code} is live! Scan de QR-code of vul de code in.`;
      if (leaveBtn) leaveBtn.style.display = 'block';
      updateQrConnectedPlayersUI();
    })
    .catch((err) => {
      window.roomEngine.connecting = false;
      if (statusEl) statusEl.textContent = `⚠️ ${firebaseErrorMessage(err)}`;
      window.liveRoom.code = null;
      window.liveRoom.connected = false;
      window.roomEngine.code = null;
      window.roomEngine.sessionRef = null;
      if (window.roomSession.localPlayersSnapshot) state.players = window.roomSession.localPlayersSnapshot.map(player => ({ ...player }));
      window.roomSession.localPlayersSnapshot = null;
      window.roomSession.hostName = null;
      window.roomSession.hostParticipates = true;
      if (hostSetup) hostSetup.style.display = 'block';
      if (qrBox) qrBox.parentElement.style.display = 'none';
      if (joinBox) joinBox.style.display = 'none';
      if (joinPlayersBox) joinPlayersBox.style.display = 'none';
      window.updateRoomLeaveButtons();
      if (leaveBtn) leaveBtn.style.display = 'none';
    });
};

window.leaveRoomFromDevice = async function(roomAlreadyClosed = false) {
  const wasHost = Boolean(window.roomSession.isHost);
  const guestNames = new Set(window.roomSession.joinedGuests.map(g => g.name.toLowerCase()));
  try {
    if (!roomAlreadyClosed && window.roomEngine.sessionRef) {
      if (wasHost) {
        const response = await roomFetch(window.roomEngine.sessionRef, { method: 'DELETE', cache: 'no-store' }, 10000);
        if (!response.ok) throw new Error(`Firebase fout (${response.status}).`);
      } else {
        const collection = window.roomSession.myParticipates ? 'players' : 'spectators';
        await window.roomEngine.write({ [collection]: { [window.roomEngine.clientId]: null } });
      }
    }
  } catch (err) {
    showToast(`⚠️ Kamer verlaten lukte niet: ${firebaseErrorMessage(err)}`);
    return;
  }
  if (window.roomEngine.pollTimer) clearInterval(window.roomEngine.pollTimer);
  if (window.roomEngine.stageSyncTimer) clearInterval(window.roomEngine.stageSyncTimer);
  window.roomEngine.stageSyncTimer = null;
  window.roomEngine.pollTimer = null;
  window.roomEngine.connected = false;
  window.roomEngine.connecting = false;
  window.roomEngine.code = null;
  window.roomEngine.sessionRef = null;
  window.roomEngine.lastApply = '';
  window.roomEngine.lastApplyParts = [];
  window.liveRoom.code = null;
  window.liveRoom.connected = false;
  if (wasHost && window.roomSession.localPlayersSnapshot) {
    state.players = window.roomSession.localPlayersSnapshot.map(player => ({ ...player }));
  } else if (wasHost) {
    state.players = state.players.filter(p => !guestNames.has(p.name.toLowerCase()));
  } else if (window.roomSession.localPlayersSnapshot) {
    state.players = window.roomSession.localPlayersSnapshot;
  }
  window.roomSession.isHost = true;
  window.roomSession.hostName = null;
  window.roomSession.hostParticipates = true;
  window.roomSession.myPlayerName = null;
  window.roomSession.myParticipates = true;
  window.roomSession.pendingRoomCode = null;
  window.roomSession.joinedGuests = [];
  window.roomSession.joinedSpectators = [];
  window.roomSession.localPlayersSnapshot = null;
  window.roomSession.myKahootChoice = null;
  window.roomSession.myVote = null;
  document.getElementById('guest-waiting-banner')?.remove();
  const track = document.getElementById('carousel-track');
  const dots = document.getElementById('carousel-dots');
  if (track) track.style.display = '';
  if (dots) dots.style.display = '';
  const modeButton = document.getElementById('global-mode-toggle-btn');
  if (modeButton) modeButton.style.display = '';
  window.closeQrModal();
  const joinBox = document.getElementById('qr-join-box');
  const qrBox = document.getElementById('real-qr-box');
  const playersBox = document.getElementById('qr-connected-players-box');
  if (joinBox) joinBox.style.display = '';
  if (qrBox) qrBox.parentElement.style.display = 'inline-block';
  if (playersBox) playersBox.style.display = '';
  const leaveBtn = document.getElementById('leave-room-btn');
  if (leaveBtn) leaveBtn.style.display = 'none';
  const qrBtn = document.getElementById('qr-status-btn');
  if (qrBtn) qrBtn.textContent = '📱 QR Koppel';
  window.updateRoomLeaveButtons();
  if (!wasHost && typeof enterHub === 'function') enterHub();
  showToast(wasHost ? '🚪 Kamer gesloten.' : '🚪 Je hebt de kamer verlaten.');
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
  const entries = [
    ...window.roomSession.joinedGuests.map(g => ({ ...g, roleLabel: '🎮' })),
    ...window.roomSession.joinedSpectators.map(s => ({ ...s, roleLabel: '👀' }))
  ];
  if (!entries.length) {
    listEl.innerHTML = 'Nog geen extra telefoons gekoppeld.';
    return;
  }
  listEl.innerHTML = entries
    .map(g => `<span class="player-chip" style="margin:2px;">${g.roleLabel} ${g.avatar} ${g.name}</span>`)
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
  window.syncGuestRoomRoleButton();
  const inp = document.getElementById('guest-join-name-input');
  if (inp) setTimeout(() => inp.focus(), 60);
};

window.selectGuestJoinAvatar = function(av) {
  window.roomSession.myAvatar = av;
  if (typeof playTone === 'function') playTone(640, 'sine', 0.06);
  openGuestJoinProfileModal(window.roomSession.pendingRoomCode);
};

window.syncGuestRoomRoleButton = function() {
  const participates = document.querySelector('input[name="guest-room-role"]:checked')?.value !== 'spectator';
  const button = document.getElementById('confirm-guest-join-btn');
  if (button && !button.disabled) button.textContent = participates ? 'Meedoen met spel 🚀' : 'Alleen meekijken 👀';
};

window.confirmGuestJoinProfile = async function() {
  const code = window.roomSession.pendingRoomCode;
  const nameInp = document.getElementById('guest-join-name-input');
  const name = (nameInp ? nameInp.value : '').trim();
  const avatar = window.roomSession.myAvatar;
  const participates = document.querySelector('input[name="guest-room-role"]:checked')?.value !== 'spectator';

  if (!code || !/^[A-Z0-9]{4}$/.test(code)) { showToast('⚠️ Ongeldige kamercode.'); return; }
  if (!name) { showToast('⚠️ Vul eerst jouw naam in!'); if (nameInp) nameInp.focus(); return; }
  if (!avatar) { showToast('⚠️ Kies eerst 1 icoon!'); return; }

  const btn = document.getElementById('confirm-guest-join-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Verbinden... ⏳'; }

  try {
    window.roomSession.localPlayersSnapshot = state.players.map(player => ({ ...player }));
    window.roomSession.myParticipates = participates;
    await window.roomEngine.connect(code, false);
    await window.roomEngine.join(name, avatar, participates);
    window.roomSession.myPlayerName = name;
    window.roomSession.myAvatar = avatar;

    const modal = document.getElementById('guest-join-profile-modal');
    if (modal) { modal.classList.remove('open'); modal.style.display = 'none'; }
    const gameAlreadyRunning = Boolean(document.getElementById('game-screen')?.classList.contains('active'));
    if (!gameAlreadyRunning && typeof enterHub === 'function') enterHub();
    applyGuestHubLock();
    window.updateRoomLeaveButtons();
    enforceMyTurnOnStage();
    showToast(participates
      ? `✅ Welkom ${avatar} ${name}! Je zit in kamer ${code}.`
      : `👀 Welkom ${avatar} ${name}! Je kijkt mee in kamer ${code}.`);
  } catch (err) {
    window.liveRoom.code = null;
    window.liveRoom.connected = false;
    window.roomSession.myParticipates = true;
    showToast(`⚠️ ${firebaseErrorMessage(err)}`);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = participates ? 'Meedoen met spel 🚀' : 'Alleen meekijken 👀'; }
  }
};

window.joinRoomByCode = function() {
  const code = (document.getElementById('join-room-code-input')?.value || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(code)) {
    showToast('⚠️ Vul een geldige kamercode van 4 tekens in.');
    return;
  }
  openGuestJoinProfileModal(code);
};

function applyGuestHubLock() {
  if (window.roomSession.isHost) return;
  const modeButton = document.getElementById('global-mode-toggle-btn');
  if (modeButton) modeButton.style.display = 'none';
  const track = document.getElementById('carousel-track');
  const dots = document.getElementById('carousel-dots');
  if (track) track.style.display = 'none';
  if (dots) dots.style.display = 'none';
  const hubWrapper = document.querySelector('#hub-screen .carousel-wrapper');
  if (hubWrapper && !document.getElementById('guest-waiting-banner')) {
    const banner = document.createElement('div');
    banner.id = 'guest-waiting-banner';
    banner.style.cssText = 'margin:auto;width:min(100%,440px);padding:26px 22px;text-align:center;background:linear-gradient(155deg,rgba(23,28,48,.98),rgba(12,14,25,.98));border:1.5px solid rgba(0,245,212,.55);border-radius:26px;box-shadow:0 18px 48px rgba(0,0,0,.55),0 0 28px rgba(0,245,212,.1);';
    const viewerOnly = window.roomSession.myParticipates === false;
    banner.innerHTML = `<div style="font-size:2.5rem;margin-bottom:10px;">${viewerOnly ? '👀' : '⏳'}</div><div style="font-family:'Fredoka',sans-serif;font-size:1.35rem;color:var(--neon-cyan);margin-bottom:8px;">${viewerOnly ? 'Je kijkt alleen mee' : 'Je zit in de wachtkamer'}</div><div style="font-size:.92rem;font-weight:800;margin-bottom:6px;">Welkom ${window.roomSession.myAvatar} ${window.roomSession.myPlayerName}</div><div style="font-size:.82rem;color:var(--text-muted);line-height:1.5;">${viewerOnly ? 'Je bent gekoppeld als kijker. Zodra de spelleider een spel start, zie je het spel op dit apparaat.' : 'Wacht tot de spelleider een spel kiest en start. Jij komt vanzelf in het spel.'}</div><div style="margin-top:16px;padding:9px 12px;border-radius:14px;background:rgba(254,228,64,.1);color:var(--neon-yellow);font-size:.76rem;font-weight:900;">👑 Alleen de spelleider kiest het spel</div>`;
    hubWrapper.append(banner);
  }
}

if (!window.__roomActionRelayInstalled) {
  window.__roomActionRelayInstalled = true;
  let roomPointerGesture = null;
  const canvasTarget = target => target?.closest?.('canvas,[data-room-canvas="true"]');
  const sendCanvasGesture = (event, phase) => {
    if (state.currentGameId === 'krokodil') return;
    if (!window.roomEngine?.connected || window.roomSession.isHost || !window.liveRoom.code || SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId) || PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId)) return;
    const stage = document.getElementById('game-stage');
    if (!stage || !stage.contains(event.target) || stage.dataset.turnLocked === 'true') { roomPointerGesture = null; return; }
    const canvas = canvasTarget(event.target);
    if (phase === 'down' && canvas) {
      roomPointerGesture = { canvas, points: [] };
      try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
    }
    if (!roomPointerGesture || !canvas) return;
    const rect = roomPointerGesture.canvas.getBoundingClientRect();
    roomPointerGesture.points.push({
      x: (event.clientX - rect.left) / Math.max(1, rect.width),
      y: (event.clientY - rect.top) / Math.max(1, rect.height)
    });
    if (phase !== 'up') return;
    const path = [];
    let node = roomPointerGesture.canvas;
    while (node && node !== stage) {
      const parent = node.parentElement;
      if (!parent) { roomPointerGesture = null; return; }
      path.unshift(roomStageChildIndex(parent, node));
      node = parent;
    }
    const points = roomPointerGesture.points;
    roomPointerGesture = null;
    if (node !== stage || !path.length) return;
    event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
    window.roomEngine.submitAction({ path, type: 'gesture', points }).catch(() => showToast('⚠️ Zet doorsturen is niet gelukt.'));
  };
  document.addEventListener('pointerdown', event => { sendCanvasGesture(event, 'down'); }, true);
  document.addEventListener('pointermove', event => { if (roomPointerGesture) sendCanvasGesture(event, 'move'); }, true);
  document.addEventListener('pointerup', event => { if (roomPointerGesture) sendCanvasGesture(event, 'up'); }, true);
  document.addEventListener('click', event => {
    if (!window.roomEngine?.connected || window.roomSession.isHost || !window.liveRoom.code || PRIVATE_ROOM_GAME_IDS.includes(state.currentGameId)) return;
    if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) return;
    const stage = document.getElementById('game-stage');
    if (!stage || !stage.contains(event.target) || stage.dataset.turnLocked === 'true') return;
    if (state.currentGameId === 'krokodil' && event.target.closest('canvas')) return;
    const fishTooth = event.target.closest('[data-fish-tooth]');
    if (state.currentGameId === 'krokodil' && fishTooth) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.roomEngine.submitAction({ type: 'fish', index: Number(fishTooth.dataset.fishTooth) })
        .catch(() => showToast('Zet doorsturen is niet gelukt. Probeer opnieuw.'));
      return;
    }
    const pestenDraw = event.target.closest('[data-pesten-draw]');
    if (state.currentGameId === 'pesten' && pestenDraw) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.roomEngine.submitAction({ type: 'pesten', action: 'draw' }).catch(() => showToast('⚠️ Kaart pakken is niet gelukt.'));
      return;
    }
    const pestenCard = event.target.closest('[data-pesten-card]');
    if (state.currentGameId === 'pesten' && pestenCard) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      window.roomEngine.submitAction({ type: 'pesten', action: 'play', index: Number(pestenCard.dataset.pestenCard) }).catch(() => showToast('⚠️ Zet doorsturen is niet gelukt.'));
      return;
    }
    const rummikubTile = event.target.closest('[data-tafelruzie-id]');
    if (state.currentGameId === 'rumikub' && rummikubTile) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      rummikubTile.classList.toggle('selected');
      const selectedCount = stage.querySelectorAll('[data-tafelruzie-id].selected').length;
      const playButton = stage.querySelector('[data-tafelruzie-play]');
      if (playButton) playButton.disabled = selectedCount < 3;
      return;
    }
    const rummikubPlay = event.target.closest('[data-tafelruzie-play]');
    if (state.currentGameId === 'rumikub' && rummikubPlay) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      const tileIds = [...stage.querySelectorAll('[data-tafelruzie-id].selected')].map(tile => tile.dataset.tafelruzieId);
      window.roomEngine.submitAction({ type: 'tafelruzie', action: 'play', tileIds }).catch(() => showToast('⚠️ Zet doorsturen is niet gelukt.'));
      return;
    }
    const control = event.target.closest('button,[onclick],a,[role="button"]') || event.target;
    const path = [];
    let node = control;
    while (node && node !== stage) {
      const parent = node.parentElement;
      if (!parent) return;
      path.unshift(roomStageChildIndex(parent, node));
      node = parent;
    }
    if (node !== stage || !path.length) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    window.roomEngine.submitAction({ path }).catch(() => showToast('⚠️ Zet doorsturen is niet gelukt.'));
  }, true);
}

function enforceMyTurnOnStage() {
  const stage = document.getElementById('game-stage');
  if (!stage) return;
  const oldBanner = document.getElementById('my-turn-lock-banner');
  if (oldBanner) oldBanner.remove();
  stage.dataset.turnLocked = 'false';
  stage.style.pointerEvents = '';

  if (!window.liveRoom.code) return;
  if (SIMULTANEOUS_QR_GAME_IDS.includes(state.currentGameId)) return;

  const activeP = typeof currentPlayer === 'function' ? currentPlayer() : null;
  const isHost = Boolean(window.roomSession.isHost);
  const playerName = isHost ? window.roomSession.hostName : window.roomSession.myPlayerName;
  const mayParticipate = isHost ? Boolean(window.roomSession.hostParticipates) : window.roomSession.myParticipates !== false;
  const activeMatchesDevice = activeP?.uid
    ? activeP.uid === window.roomEngine?.authUid
    : Boolean(activeP && playerName && activeP.name.toLowerCase() === playerName.toLowerCase());
  const controller = false;
  const isMyTurn = isHost && controller ? true : !(controller && !isHost) && mayParticipate && activeMatchesDevice;
  const isLocked = !isMyTurn;
  stage.dataset.turnLocked = String(isLocked);
  stage.style.pointerEvents = (isLocked || stage.dataset.actionPending === 'true') ? 'none' : '';

  const banner = document.createElement('div');
  banner.id = 'my-turn-lock-banner';
  banner.className = 'turn-lock-banner';
  if (isHost && controller) {
    banner.innerHTML = '🎮 <strong>Jij bedient het bord</strong>';
  } else if (controller && !isHost) {
    banner.innerHTML = '👀 <strong>De spelleider bedient het bord</strong>';
  } else if (!mayParticipate) {
    banner.innerHTML = '👀 <strong>Je kijkt alleen mee</strong>';
  } else if (isMyTurn) {
    banner.innerHTML = '⚡ <strong>Jij bent aan de beurt!</strong>';
    banner.style.borderColor = 'var(--neon-green)';
    banner.style.color = 'var(--neon-green)';
  } else {
    banner.innerHTML = `⏳ <strong>${activeP ? activeP.avatar + ' ' + activeP.name : 'Een speler'}</strong> is aan de beurt`;
  }
  stage.prepend(banner);
}

function uniqueRoomPrompts(list) {
  const seen = new Set();
  return list.filter(item => { const key = questionIdentity(item); if (!key || seen.has(key)) return false; seen.add(key); return true; });
}
function renderKahoot() {
  const stage = document.getElementById('game-stage');
  const questions = uniqueRoomPrompts(KAHOOT_QUESTIONS);
  const qIdx = window.roomSession.kahootIndex;
  if (qIdx >= questions.length) return endQuestionGame();
  const item = questions[qIdx];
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
        <span class="mode-tag punten">VRAAG ${qIdx + 1}/${questions.length}</span>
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
      <span>Kahoot Vraag <strong>${qIdx + 1}/${questions.length}</strong></span>
      <span class="mode-tag punten">${ansEntries.length} antwoorden</span>
    </div>
    <div class="prompt-card" style="padding:16px;">
      <div class="prompt-category">QUIZ LIVE</div>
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
      ${ansEntries.length ? `<div style="margin-top:10px;font-size:0.78rem;color:#00f5d4;font-weight:800;">Binnen: ${ansEntries.map(([uid, cIdx]) => `${state.players.find(player => player.uid === uid)?.name || 'Speler'} (${shapes[cIdx]?.icon || '?'})`).join(' • ')}</div>` : ''}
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
  window.roomEngine.writeSessionChild(`kahootAnswers/${encodeURIComponent(window.roomEngine.authUid)}`, choiceIdx).catch(() => { window.roomSession.myKahootChoice = null; renderKahoot(); });
};

window.revealKahootAnswer = function() {
  if (window.roomSession.kahootRevealed || window.roomSession.kahootIndex >= uniqueRoomPrompts(KAHOOT_QUESTIONS).length) return;
  window.roomSession.kahootRevealed = true;
  const questions = uniqueRoomPrompts(KAHOOT_QUESTIONS);
  const qIdx = window.roomSession.kahootIndex;
  if (qIdx >= questions.length) return endQuestionGame();
  const item = questions[qIdx];
  Object.entries(window.roomSession.kahootAnswers || {}).forEach(([pName, cIdx]) => {
    if (cIdx === item.correct) {
      const p = state.players.find(pl => pl.uid === pName || pl.name.toLowerCase() === pName.toLowerCase());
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
  const prompts = uniqueRoomPrompts(STEM_PROMPTS);
  const prompt = prompts[window.roomSession.stemIdx];
  if (prompt === undefined) return endQuestionGame();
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
  const prompts = uniqueRoomPrompts(WIE_TWEE_PROMPTS);
  const prompt = prompts[window.roomSession.stemIdx];
  if (prompt === undefined || !state.players.length) return endQuestionGame();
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
  window.roomEngine.writeSessionChild(`votes/${encodeURIComponent(window.roomEngine.authUid)}`, choice).catch(() => { window.roomSession.myVote = null; });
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
    window.roomEngine.buzzStartTimer = setTimeout(() => {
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
  window.roomEngine.writeSessionChild(`buzzWinner`, window.roomEngine.authUid).catch(() => {});
};

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !window.roomEngine?.connected) return;
  window.roomEngine.lastApplyParts = [];
  window.roomEngine.authenticate().then(() => window.roomEngine.poll()).catch(() => {});
});

window.addEventListener('pageshow', () => {
  if (!window.roomEngine?.connected) return;
  window.roomEngine.lastApplyParts = [];
  window.roomEngine.authenticate().then(() => window.roomEngine.poll()).catch(() => {});
});
window.addEventListener('online', () => {
  if (window.roomEngine?.connected) window.roomEngine.poll();
});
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
